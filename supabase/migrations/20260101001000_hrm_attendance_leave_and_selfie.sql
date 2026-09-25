-- ============================================================================
-- BarberX ERP · Phase 4 · Migration 11
-- HRM: geofenced GPS attendance with clock-out selfies, plus leave/shift-swap
-- requests.
--
-- The geofencing decision is made in the database, not in the browser: a
-- client can report whatever coordinates it likes, so
-- `guard_attendance_geofence()` recomputes the distance from the branch's own
-- latitude/longitude and overwrites `is_within_radius`.
-- ============================================================================

-- ── 1. Attendance: extra audit + clock-out selfie columns ───────────────────
alter table public.attendances
  add column if not exists offline_id varchar(100) unique,
  add column if not exists accuracy_meters numeric(10, 2),
  add column if not exists distance_meters numeric(10, 2),
  add column if not exists is_clock_out_within_radius boolean,
  add column if not exists clock_out_latitude numeric(10, 8),
  add column if not exists clock_out_longitude numeric(11, 8),
  add column if not exists clock_out_distance_meters numeric(10, 2),
  add column if not exists clock_out_selfie_url text,
  add column if not exists note text;

comment on column public.attendances.distance_meters is
  'Haversine distance from the branch at clock-in, computed server-side.';
comment on column public.attendances.offline_id is
  'Client-generated GUID for the clock-in event; makes offline replay idempotent.';
comment on column public.attendances.is_within_radius is
  'Authoritative geofence verdict at clock-in (client value is overwritten).';

-- ── 2. Haversine distance in metres ─────────────────────────────────────────
create or replace function public.haversine_meters(
  p_lat1 numeric,
  p_lon1 numeric,
  p_lat2 numeric,
  p_lon2 numeric
)
returns numeric
language sql
immutable
as $$
  select round(
    6371000 * 2 * asin(
      sqrt(
        power(sin(radians(p_lat2 - p_lat1) / 2), 2)
        + cos(radians(p_lat1)) * cos(radians(p_lat2))
          * power(sin(radians(p_lon2 - p_lon1) / 2), 2)
      )
    ),
    2
  );
$$;

comment on function public.haversine_meters(numeric, numeric, numeric, numeric) is
  'Great-circle distance in metres between two WGS84 points.';

-- ── 3. Geofence guard ───────────────────────────────────────────────────────
create or replace function public.guard_attendance_geofence()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lat numeric;
  v_lon numeric;
  v_radius int;
  v_distance numeric;
begin
  select b.latitude, b.longitude, b.radius_meters
    into v_lat, v_lon, v_radius
  from public.branches b
  where b.id = new.branch_id;

  if v_lat is null then
    return new;
  end if;

  -- Clock-in side.
  v_distance := public.haversine_meters(new.latitude, new.longitude, v_lat, v_lon);
  new.distance_meters := v_distance;
  new.is_within_radius := v_distance <= v_radius;

  -- An out-of-range clock-in can never be silently recorded as PRESENT.
  if not new.is_within_radius and coalesce(new.status, 'PRESENT') = 'PRESENT' then
    new.status := 'OUT_OF_RANGE';
  end if;

  -- Clock-out side, only when coordinates were supplied.
  if new.clock_out_latitude is not null and new.clock_out_longitude is not null then
    new.clock_out_distance_meters := public.haversine_meters(
      new.clock_out_latitude, new.clock_out_longitude, v_lat, v_lon
    );
    new.is_clock_out_within_radius := new.clock_out_distance_meters <= v_radius;
  end if;

  return new;
end $$;

drop trigger if exists trg_guard_attendance_geofence on public.attendances;
create trigger trg_guard_attendance_geofence
  before insert or update on public.attendances
  for each row execute function public.guard_attendance_geofence();

grant execute on function public.haversine_meters(numeric, numeric, numeric, numeric)
  to authenticated, service_role;

-- ── 4. Offline idempotency keys ────────────────────────────────────────────
-- The mobile queues replay until an upload is acknowledged, so both tables
-- need the same `offline_id` unique key the POS uses: a retry inserts with
-- ON CONFLICT-equivalent 23505 and the client treats that as "already stored".
alter table public.barber_haircut_notes
  add column if not exists offline_id varchar(100) unique;

comment on column public.barber_haircut_notes.offline_id is
  'Client-generated GUID; makes replaying the offline queue idempotent.';

-- ── 5. Leave & shift-swap requests ──────────────────────────────────────────
create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  offline_id varchar(100) unique,
  user_id uuid not null references public.users (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  request_type varchar(20) not null default 'LEAVE'
    check (request_type in ('LEAVE', 'SHIFT_SWAP')),
  start_date date not null,
  end_date date not null,
  reason text not null,
  /** Colleague to swap shifts with, for SHIFT_SWAP requests. */
  swap_with_user_id uuid references public.users (id) on delete set null,
  status varchar(20) not null default 'PENDING'
    check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
  reviewed_by uuid references public.users (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  constraint leave_requests_date_order check (end_date >= start_date)
);

comment on table public.leave_requests is
  'Self-service leave and shift-swap requests submitted by staff and reviewed by a manager.';
comment on column public.leave_requests.offline_id is
  'Client-generated GUID; makes replaying the offline queue idempotent.';

create index if not exists idx_leave_requests_user on public.leave_requests (user_id, start_date desc);
create index if not exists idx_leave_requests_branch_status on public.leave_requests (branch_id, status);
create index if not exists idx_leave_requests_pending
  on public.leave_requests (branch_id) where status = 'PENDING';

alter table public.leave_requests enable row level security;

drop policy if exists leave_requests_select on public.leave_requests;
create policy leave_requests_select
  on public.leave_requests for select
  to authenticated
  using (user_id = auth.uid() or public.can_read_branch(branch_id));

drop policy if exists leave_requests_insert_own on public.leave_requests;
create policy leave_requests_insert_own
  on public.leave_requests for insert
  to authenticated
  with check (user_id = auth.uid() and public.can_operate_branch(branch_id));

-- The owner may cancel their own pending request; managers may decide it.
drop policy if exists leave_requests_update on public.leave_requests;
create policy leave_requests_update
  on public.leave_requests for update
  to authenticated
  using (
    public.can_manage_branch(branch_id)
    or (user_id = auth.uid() and status = 'PENDING')
  )
  with check (
    public.can_manage_branch(branch_id)
    or (user_id = auth.uid() and status in ('PENDING', 'CANCELLED'))
  );

drop policy if exists leave_requests_delete_super_admin on public.leave_requests;
create policy leave_requests_delete_super_admin
  on public.leave_requests for delete
  to authenticated
  using (public.is_super_admin());

-- ── 6. Let branch managers verify their own team's selfies ─────────────────
-- Migration 9 only let a staff member read their own folder, which left the
-- manager attendance screen unable to show the photo it exists to verify.
-- This policy is branch-scoped (not role-scoped) on purpose: a manager can
-- read a selfie only when the matching attendance row is in a branch they can
-- already read, so it cannot leak across branches.
create index if not exists idx_attendances_selfie_path
  on public.attendances (selfie_url);
create index if not exists idx_attendances_clock_out_selfie_path
  on public.attendances (clock_out_selfie_url)
  where clock_out_selfie_url is not null;

drop policy if exists "attendance_selfies_read_branch" on storage.objects;
create policy "attendance_selfies_read_branch"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'attendance-selfies'
    and exists (
      select 1
      from public.attendances a
      where (a.selfie_url = name or a.clock_out_selfie_url = name)
        and public.can_read_branch(a.branch_id)
    )
  );

-- ── 7. Barber portfolio photos bucket is already declared in migration 9 ────
-- (`barber-portfolio`), used by barber_haircut_notes.photo_url.
