-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 1 of 9
-- Extensions & enum types
--
-- Safe to run more than once: enum creation is guarded, so this file can also
-- be pasted straight into the Supabase SQL editor.
-- ============================================================================

-- bcrypt (crypt / gen_salt) for the 6-digit staff PIN. On Supabase, extensions
-- live in the dedicated `extensions` schema.
create extension if not exists "pgcrypto" with schema extensions;

-- ── Enums ───────────────────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum (
      'SUPER_ADMIN', 'AREA_MANAGER', 'BRANCH_MANAGER', 'CASHIER', 'BARBER'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'transfer_status') then
    create type public.transfer_status as enum (
      'PENDING', 'APPROVED', 'SHIPPED', 'RECEIVED', 'REJECTED'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'transaction_status') then
    create type public.transaction_status as enum ('COMPLETED', 'VOID', 'REFUNDED');
  end if;

  if not exists (select 1 from pg_type where typname = 'payment_method') then
    create type public.payment_method as enum ('CASH', 'QRIS', 'EDC', 'SPLIT');
  end if;

  if not exists (select 1 from pg_type where typname = 'return_reason') then
    create type public.return_reason as enum (
      'DEFECTIVE', 'WRONG_ITEM', 'EXPIRED', 'DAMAGED_IN_TRANSIT'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'return_status') then
    create type public.return_status as enum (
      'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SHIPPED', 'COMPLETED', 'REJECTED'
    );
  end if;
end $$;
