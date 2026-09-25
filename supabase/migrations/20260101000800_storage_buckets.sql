-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 9 of 9
-- Storage buckets for GPS attendance selfies, barber portfolio photos and
-- RTV damage evidence, plus object-level policies.
--
-- Convention: every upload path starts with the uploader's auth uid,
-- e.g. `<user-uuid>/2026-09-26-clockin.jpg`, so folder ownership doubles as
-- the access rule.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('attendance-selfies', 'attendance-selfies', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp']),
  ('barber-portfolio', 'barber-portfolio', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp']),
  ('rtv-evidence', 'rtv-evidence', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- ── Attendance selfies: own folder only, Super Admin may audit ──────────────
drop policy if exists "attendance_selfies_insert_own" on storage.objects;
create policy "attendance_selfies_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'attendance-selfies'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "attendance_selfies_read_own" on storage.objects;
create policy "attendance_selfies_read_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'attendance-selfies'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_super_admin())
  );

drop policy if exists "attendance_selfies_delete_own" on storage.objects;
create policy "attendance_selfies_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'attendance-selfies'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_super_admin())
  );

-- ── Barber portfolio: owner writes, branch managers may review ──────────────
drop policy if exists "barber_portfolio_insert_own" on storage.objects;
create policy "barber_portfolio_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'barber-portfolio'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "barber_portfolio_read" on storage.objects;
create policy "barber_portfolio_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'barber-portfolio'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_manager_tier())
  );

drop policy if exists "barber_portfolio_delete_own" on storage.objects;
create policy "barber_portfolio_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'barber-portfolio'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_super_admin())
  );

-- ── RTV damage evidence: any staff uploads, managers review ─────────────────
drop policy if exists "rtv_evidence_insert_staff" on storage.objects;
create policy "rtv_evidence_insert_staff"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'rtv-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "rtv_evidence_read" on storage.objects;
create policy "rtv_evidence_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'rtv-evidence'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_manager_tier())
  );

drop policy if exists "rtv_evidence_delete" on storage.objects;
create policy "rtv_evidence_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'rtv-evidence'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_super_admin())
  );
