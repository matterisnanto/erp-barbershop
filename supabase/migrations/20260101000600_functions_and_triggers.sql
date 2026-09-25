-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 7 of 9
-- Functions & triggers:
--   · updated_at bookkeeping
--   · auth helpers used by every RLS policy
--   · 6-digit PIN hashing, PIN login with brute-force lockout
--   · privilege-escalation guard and append-only audit log
--
-- All helper functions are SECURITY DEFINER: they read public.users while
-- bypassing RLS (the migration role owns the tables), which is what makes
-- `users` policies possible without infinite recursion.
-- ============================================================================

-- ── updated_at bookkeeping ──────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_branches_updated_at on public.branches;
create trigger trg_branches_updated_at
  before update on public.branches
  for each row execute function public.set_updated_at();

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

drop trigger if exists trg_assets_updated_at on public.assets;
create trigger trg_assets_updated_at
  before update on public.assets
  for each row execute function public.set_updated_at();

-- ── Auth helpers (used by RLS) ──────────────────────────────────────────────
create or replace function public.auth_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select u.role from public.users u where u.id = auth.uid();
$$;

create or replace function public.auth_branch_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select u.branch_id from public.users u where u.id = auth.uid();
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select u.role = 'SUPER_ADMIN' from public.users u where u.id = auth.uid()), false);
$$;

create or replace function public.is_area_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select u.role = 'AREA_MANAGER' from public.users u where u.id = auth.uid()), false);
$$;

create or replace function public.is_branch_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select u.role = 'BRANCH_MANAGER' from public.users u where u.id = auth.uid()), false);
$$;

create or replace function public.is_manager_tier()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin() or public.is_area_manager() or public.is_branch_manager();
$$;

-- Super Admin & Area Manager see every branch; everyone else only their own.
create or replace function public.can_read_branch(p_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_super_admin()
    or public.is_area_manager()
    or (p_branch_id is not null and p_branch_id = public.auth_branch_id());
$$;

-- The branch the signed-in user actually belongs to (cashier / barber scope).
create or replace function public.can_operate_branch(p_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_super_admin()
    or (p_branch_id is not null and p_branch_id = public.auth_branch_id());
$$;

-- Branch Manager rules over their own branch; Super Admin over all of them.
create or replace function public.can_manage_branch(p_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_super_admin()
    or public.is_area_manager()
    or (public.is_branch_manager() and p_branch_id is not null and p_branch_id = public.auth_branch_id());
$$;

create or replace function public.can_read_user_branch(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.can_read_branch((select u.branch_id from public.users u where u.id = p_user_id)),
    false
  );
$$;

-- Transaction-scoped helpers. SECURITY DEFINER avoids RLS recursion when they
-- are called from policies on transaction_items.
create or replace function public.can_read_transaction(p_transaction_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.can_read_branch((select t.branch_id from public.transactions t where t.id = p_transaction_id)),
    false
  );
$$;

create or replace function public.can_operate_transaction(p_transaction_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.can_operate_branch((select t.branch_id from public.transactions t where t.id = p_transaction_id)),
    false
  );
$$;

create or replace function public.can_manage_transaction(p_transaction_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.can_manage_branch((select t.branch_id from public.transactions t where t.id = p_transaction_id)),
    false
  );
$$;

-- ── Privilege escalation guard ──────────────────────────────────────────────
-- Staff may edit their own profile row, but only Super Admin (or a trusted
-- server-side/service-role context, where auth.uid() is null) may change role,
-- branch, active status or employee code.
create or replace function public.guard_user_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_super_admin() then
    return new;
  end if;

  if new.role is distinct from old.role
     or new.branch_id is distinct from old.branch_id
     or new.is_active is distinct from old.is_active
     or new.employee_code is distinct from old.employee_code then
    raise exception
      'Hanya Super Admin yang boleh mengubah role, cabang, status aktif, atau kode karyawan';
  end if;

  return new;
end $$;

drop trigger if exists trg_guard_user_update on public.users;
create trigger trg_guard_user_update
  before update on public.users
  for each row execute function public.guard_user_update();

-- ── Auto-provision a profile row for every new auth user ────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, full_name, phone, role, branch_id, employee_code)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'phone',
    case
      when new.raw_user_meta_data ->> 'role' in
        ('SUPER_ADMIN', 'AREA_MANAGER', 'BRANCH_MANAGER', 'CASHIER', 'BARBER')
        then (new.raw_user_meta_data ->> 'role')::public.user_role
      else 'BARBER'::public.user_role
    end,
    nullif(new.raw_user_meta_data ->> 'branch_id', '')::uuid,
    nullif(new.raw_user_meta_data ->> 'employee_code', '')
  )
  on conflict (id) do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Append-only audit log ───────────────────────────────────────────────────
create or replace function public.prevent_audit_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs bersifat append-only: update dan delete dilarang';
end $$;

drop trigger if exists trg_audit_logs_append_only on public.audit_logs;
create trigger trg_audit_logs_append_only
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_mutation();

-- ── Central audit writer ────────────────────────────────────────────────────
-- All server-side audit writes go through here. Besides keeping the call sites
tidy, it removes a real PL/pgSQL hazard: inside `verify_pin` the OUT parameters
are named `user_id` / `branch_id`, which would shadow the identically named
`audit_logs` columns in an inline INSERT.
--
-- An authenticated caller can never forge another user's audit trail: the
-- `user_id` is forced to the JWT subject whenever a subject exists.
create or replace function public.log_audit(
  p_user_id uuid,
  p_branch_id uuid,
  p_action text,
  p_entity_name text,
  p_entity_id text,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (user_id, branch_id, action, entity_name, entity_id, details)
  values (
    case when auth.uid() is not null then auth.uid() else p_user_id end,
    p_branch_id,
    p_action,
    p_entity_name,
    p_entity_id,
    coalesce(p_details, '{}'::jsonb)
  );
end $$;

-- ── 6-digit PIN: hashing ────────────────────────────────────────────────────
create or replace function public.hash_pin(p_pin text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_pin is null or p_pin !~ '^[0-9]{6}$' then
    raise exception 'PIN harus tepat 6 digit angka';
  end if;

  return extensions.crypt(p_pin, extensions.gen_salt('bf', 10));
end $$;

-- Set / rotate a staff PIN. Only the owner or a Super Admin may do this.
create or replace function public.set_user_pin(p_user_id uuid, p_pin text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not exists (select 1 from public.users u where u.id = p_user_id) then
    raise exception 'Pengguna tidak ditemukan';
  end if;

  if auth.uid() is not null and auth.uid() <> p_user_id and not public.is_super_admin() then
    raise exception 'Hanya pemilik akun atau Super Admin yang boleh mengubah PIN';
  end if;

  update public.users
     set pin_code = public.hash_pin(p_pin),
         pin_updated_at = now(),
         pin_failed_attempts = 0,
         pin_locked_until = null
   where id = p_user_id;

  perform public.log_audit(
    auth.uid(),
    (select u.branch_id from public.users u where u.id = p_user_id),
    'SET_PIN',
    'users',
    p_user_id::text,
    jsonb_build_object('changed_by', auth.uid(), 'at', now())
  );
end $$;

-- ── 6-digit PIN: verification with lockout ──────────────────────────────────
-- Returns exactly one row describing the outcome. Deliberately does NOT raise
-- on a wrong PIN, so that the failed attempt audit row is committed instead of
-- being rolled back by the exception.
--
-- status: OK | NOT_FOUND | INACTIVE | NO_PIN | LOCKED | INVALID
create or replace function public.verify_pin(p_identifier text, p_pin text)
returns table (
  user_id uuid,
  email text,
  full_name text,
  role public.user_role,
  branch_id uuid,
  status text,
  message text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_email text;
  v_full_name text;
  v_role public.user_role;
  v_branch_id uuid;
  v_is_active boolean;
  v_pin_hash text;
  v_attempts int;
  v_locked_until timestamptz;
  v_max_attempts constant int := 5;
  v_lock_minutes constant int := 15;
begin
  select u.id, au.email, u.full_name, u.role, u.branch_id, u.is_active,
         u.pin_code, coalesce(u.pin_failed_attempts, 0), u.pin_locked_until
    into v_id, v_email, v_full_name, v_role, v_branch_id, v_is_active,
         v_pin_hash, v_attempts, v_locked_until
  from public.users u
  join auth.users au on au.id = u.id
  where lower(au.email) = lower(trim(p_identifier))
     or u.employee_code = trim(p_identifier)
     or u.phone = trim(p_identifier)
  limit 1;

  if v_id is null then
    return query select
      null::uuid, null::text, null::text, null::public.user_role, null::uuid,
      'NOT_FOUND'::text, 'Akun tidak ditemukan'::text;
    return;
  end if;

  if not coalesce(v_is_active, false) then
    perform public.log_audit(
      v_id, v_branch_id, 'LOGIN_PIN_BLOCKED', 'users', v_id::text,
      jsonb_build_object('reason', 'INACTIVE')
    );

    return query select v_id, v_email, v_full_name, v_role, v_branch_id,
      'INACTIVE'::text, 'Akun tidak aktif. Hubungi Branch Manager.'::text;
    return;
  end if;

  if v_pin_hash is null then
    return query select v_id, v_email, v_full_name, v_role, v_branch_id,
      'NO_PIN'::text, 'PIN belum diatur untuk akun ini.'::text;
    return;
  end if;

  if v_locked_until is not null and v_locked_until > now() then
    return query select v_id, v_email, v_full_name, v_role, v_branch_id,
      'LOCKED'::text,
      ('PIN terkunci sementara sampai ' || to_char(v_locked_until, 'HH24:MI') || '.')::text;
    return;
  end if;

  if extensions.crypt(p_pin, v_pin_hash) = v_pin_hash then
    update public.users
       set pin_failed_attempts = 0, pin_locked_until = null
     where id = v_id;

    perform public.log_audit(
      v_id, v_branch_id, 'LOGIN_PIN_SUCCESS', 'users', v_id::text,
      jsonb_build_object('identifier', p_identifier)
    );

    return query select v_id, v_email, v_full_name, v_role, v_branch_id,
      'OK'::text, 'PIN terverifikasi'::text;
    return;
  end if;

  v_attempts := v_attempts + 1;

  update public.users
     set pin_failed_attempts = v_attempts,
         pin_locked_until = case
           when v_attempts >= v_max_attempts then now() + make_interval(mins => v_lock_minutes)
           else null
         end
   where id = v_id;

  perform public.log_audit(
    v_id, v_branch_id, 'LOGIN_PIN_FAILED', 'users', v_id::text,
    jsonb_build_object('attempts', v_attempts, 'max_attempts', v_max_attempts)
  );

  if v_attempts >= v_max_attempts then
    return query select v_id, v_email, v_full_name, v_role, v_branch_id,
      'LOCKED'::text,
      ('PIN salah ' || v_max_attempts || ' kali. Akun terkunci ' || v_lock_minutes || ' menit.')::text;
    return;
  end if;

  return query select v_id, v_email, v_full_name, v_role, v_branch_id,
    'INVALID'::text,
    ('PIN salah. Sisa ' || (v_max_attempts - v_attempts) || ' percobaan.')::text;
end $$;

-- ── Grants ──────────────────────────────────────────────────────────────────
-- RLS policies run as the querying role, so `authenticated` needs EXECUTE on
-- the branch helpers.
revoke all on function public.auth_role() from public;
revoke all on function public.auth_branch_id() from public;
revoke all on function public.is_super_admin() from public;
revoke all on function public.is_area_manager() from public;
revoke all on function public.is_branch_manager() from public;
revoke all on function public.is_manager_tier() from public;
revoke all on function public.can_read_branch(uuid) from public;
revoke all on function public.can_operate_branch(uuid) from public;
revoke all on function public.can_manage_branch(uuid) from public;
revoke all on function public.can_read_user_branch(uuid) from public;
revoke all on function public.can_read_transaction(uuid) from public;
revoke all on function public.can_operate_transaction(uuid) from public;
revoke all on function public.can_manage_transaction(uuid) from public;

grant execute on function public.auth_role() to authenticated, service_role;
grant execute on function public.auth_branch_id() to authenticated, service_role;
grant execute on function public.is_super_admin() to authenticated, service_role;
grant execute on function public.is_area_manager() to authenticated, service_role;
grant execute on function public.is_branch_manager() to authenticated, service_role;
grant execute on function public.is_manager_tier() to authenticated, service_role;
grant execute on function public.can_read_branch(uuid) to authenticated, service_role;
grant execute on function public.can_operate_branch(uuid) to authenticated, service_role;
grant execute on function public.can_manage_branch(uuid) to authenticated, service_role;
grant execute on function public.can_read_user_branch(uuid) to authenticated, service_role;
grant execute on function public.can_read_transaction(uuid) to authenticated, service_role;
grant execute on function public.can_operate_transaction(uuid) to authenticated, service_role;
grant execute on function public.can_manage_transaction(uuid) to authenticated, service_role;

grant execute on function public.set_user_pin(uuid, text) to authenticated, service_role;

-- `anon` must not be able to write audit rows at all.
revoke all on function public.log_audit(uuid, uuid, text, text, text, jsonb) from public, anon;
grant execute on function public.log_audit(uuid, uuid, text, text, text, jsonb) to authenticated, service_role;

-- PIN hashing is never callable from the browser, and PIN verification is
-- server-only (service_role) because it mints sessions in the Next.js server.
revoke all on function public.hash_pin(text) from public, anon, authenticated;
revoke all on function public.verify_pin(text, text) from public, anon, authenticated;
grant execute on function public.verify_pin(text, text) to service_role;
