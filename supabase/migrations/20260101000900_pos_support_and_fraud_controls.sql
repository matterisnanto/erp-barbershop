-- ============================================================================
-- BarberX ERP · Phase 3 · Migration 10
-- POS cashier support & fraud controls:
--   · transaction_payments (split payment breakdown required for cash-drawer math)
--   · next_invoice_number()  — per-branch daily receipt numbering
--   · daily_cash_expected()  — system-expected cash for shift reconciliation
--   · guard_transaction_discount() — DB-level backstop for manual discounts
-- ============================================================================

-- ── 1. Split payment breakdown ──────────────────────────────────────────────
-- `transactions.payment_method` alone cannot describe a split tender, so the
-- per-tender rows live here. Cash reconciliation sums the CASH rows.
create table if not exists public.transaction_payments (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  method public.payment_method not null,
  amount numeric(12, 2) not null check (amount > 0),
  reference_no varchar(100),
  created_at timestamptz not null default now()
);

create index if not exists idx_transaction_payments_transaction
  on public.transaction_payments (transaction_id);
create index if not exists idx_transaction_payments_method
  on public.transaction_payments (method);

alter table public.transaction_payments enable row level security;

drop policy if exists transaction_payments_select on public.transaction_payments;
create policy transaction_payments_select
  on public.transaction_payments for select
  to authenticated
  using (public.can_read_transaction(transaction_id));

drop policy if exists transaction_payments_insert on public.transaction_payments;
create policy transaction_payments_insert
  on public.transaction_payments for insert
  to authenticated
  with check (public.can_operate_transaction(transaction_id));

drop policy if exists transaction_payments_delete on public.transaction_payments;
create policy transaction_payments_delete
  on public.transaction_payments for delete
  to authenticated
  using (public.can_manage_transaction(transaction_id));

-- ── 1b. Promo code on the sale ─────────────────────────────────────────────
-- Lets the discount guard tell an automatic promo (pre-approved) apart from a
-- manual override (needs a manager), because both land in discount_amount.
alter table public.transactions
  add column if not exists promo_code varchar(40);

-- ── 2. Receipt numbering ────────────────────────────────────────────────────
-- INVOICE-<branch> … e.g. INV-SDM-20260926-0007. Counting rows is not
-- concurrency-proof, which is fine here: `transactions.invoice_number` is
-- UNIQUE, so the sync engine retries on a collision.
create or replace function public.next_invoice_number(p_branch_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_code text;
  v_seq int;
begin
  select coalesce(b.code, 'BRX') into v_code
  from public.branches b where b.id = p_branch_id;

  select count(*) + 1 into v_seq
  from public.transactions t
  where t.branch_id = p_branch_id
    and t.created_at::date = current_date;

  return format('INV-%s-%s-%s', v_code, to_char(current_date, 'YYYYMMDD'),
                lpad(v_seq::text, 4, '0'));
end $$;

grant execute on function public.next_invoice_number(uuid) to authenticated, service_role;

-- ── 3. Expected cash for a shift ────────────────────────────────────────────
-- Cash tenders (from the split table when present, otherwise the legacy
-- single-method column), with refunds subtracted. Used by the cash drawer
-- handover screen to compute the discrepancy.
create or replace function public.daily_cash_expected(p_branch_id uuid, p_shift_date date)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  with cash_parts as (
    select t.status, tp.amount
    from public.transactions t
    join public.transaction_payments tp on tp.transaction_id = t.id
    where t.branch_id = p_branch_id
      and t.created_at::date = p_shift_date
      and tp.method = 'CASH'

    union all

    select t.status, t.final_amount
    from public.transactions t
    where t.branch_id = p_branch_id
      and t.created_at::date = p_shift_date
      and t.payment_method = 'CASH'
      and not exists (
        select 1 from public.transaction_payments tp
        where tp.transaction_id = t.id
      )
  )
  select coalesce(
    sum(case when status = 'REFUNDED' then -amount else amount end),
    0
  )
  from cash_parts
  where status <> 'VOID';
$$;

comment on function public.daily_cash_expected(uuid, date) is
  'Net cash the drawer should hold from sales on that date (refunds subtracted, voids excluded).';

grant execute on function public.daily_cash_expected(uuid, date) to authenticated, service_role;

-- ── 4. Manual discount backstop ─────────────────────────────────────────────
-- The POS UI already asks for a manager PIN above 10%, but the client is not
-- a trust boundary: this trigger makes the rule true regardless of how the row
-- is written (REST, service role, psql).
create or replace function public.guard_transaction_discount()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_base numeric;
  v_ratio numeric;
  v_promo_ratio numeric := 0;
  v_manual_ratio numeric;
  v_approver_role public.user_role;
  v_approver_branch uuid;
begin
  v_base := coalesce(nullif(new.subtotal_amount, 0), new.total_amount);

  if v_base is null or v_base <= 0 then
    return new;
  end if;

  v_ratio := new.discount_amount / v_base;

  -- Automatic promo discounts are pre-approved by the promo engine. An
  -- unrecognised code is treated as "no promo", i.e. the strict path.
  if new.promo_code is not null then
    v_promo_ratio := case upper(new.promo_code)
      when 'HAPPY_HOUR_15' then 0.15
      when 'EARLY_BIRD_10' then 0.10
      when 'RETAIL_BUNDLE_5' then 0.05
      else 0
    end;
  end if;

  -- Whatever the promo does not explain is a manual discount.
  v_manual_ratio := v_ratio - least(v_promo_ratio, v_ratio);

  if v_manual_ratio <= 0.10 then
    return new;
  end if;

  if new.approved_by_manager_id is null then
    raise exception
      'Diskon manual di atas 10%% wajib otorisasi PIN Branch Manager (approved_by_manager_id kosong)';
  end if;

  select u.role, u.branch_id
    into v_approver_role, v_approver_branch
  from public.users u
  where u.id = new.approved_by_manager_id;

  if v_approver_role is null
     or v_approver_role not in ('SUPER_ADMIN', 'AREA_MANAGER', 'BRANCH_MANAGER') then
    raise exception 'Otorisasi diskon harus dilakukan oleh manager (role saat ini: %)',
      coalesce(v_approver_role::text, 'tidak ditemukan');
  end if;

  if v_approver_role <> 'SUPER_ADMIN'
     and v_approver_branch is distinct from new.branch_id then
    raise exception 'Manager pemberi otorisasi harus berada di cabang transaksi';
  end if;

  return new;
end $$;

drop trigger if exists trg_guard_transaction_discount on public.transactions;
create trigger trg_guard_transaction_discount
  before insert or update on public.transactions
  for each row execute function public.guard_transaction_discount();
