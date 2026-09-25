-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 5 of 9
-- Finance & accounting (Odoo style) plus physical asset management.
--
-- NOTE: the `assets` table is required by the PRD (module 11) but was missing
-- from the TRD DDL, so it is defined here.
-- ============================================================================

-- ── 16. Chart of accounts ───────────────────────────────────────────────────
create table if not exists public.chart_of_accounts (
  id uuid primary key default gen_random_uuid(),
  code varchar(20) unique not null,
  name varchar(100) not null,
  type varchar(30) not null
    check (type in ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')),
  parent_code varchar(20),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── 17. Journal entries ─────────────────────────────────────────────────────
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  entry_date date not null default current_date,
  description varchar(255) not null,
  reference varchar(100),
  source varchar(40) not null default 'MANUAL'
    check (source in ('MANUAL', 'POS', 'PURCHASE', 'PURCHASE_RETURN', 'PAYROLL', 'DEPRECIATION')),
  total_debit numeric(14, 2) not null default 0,
  total_credit numeric(14, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.journal_items (
  id uuid primary key default gen_random_uuid(),
  journal_entry_id uuid not null references public.journal_entries (id) on delete cascade,
  account_id uuid not null references public.chart_of_accounts (id),
  debit numeric(14, 2) not null default 0,
  credit numeric(14, 2) not null default 0,
  constraint journal_items_single_side
    check (not (debit > 0 and credit > 0))
);

-- ── 18. Physical assets & straight-line depreciation ────────────────────────
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  asset_code varchar(50) unique not null,
  name varchar(120) not null,
  category varchar(50) not null default 'EQUIPMENT',
  purchase_date date not null,
  purchase_cost numeric(14, 2) not null check (purchase_cost >= 0),
  salvage_value numeric(14, 2) not null default 0,
  useful_life_months int not null default 60 check (useful_life_months > 0),
  accumulated_depreciation numeric(14, 2) not null default 0,
  last_depreciation_at date,
  next_maintenance_date date,
  maintenance_interval_days int not null default 90,
  condition varchar(30) not null default 'GOOD'
    check (condition in ('GOOD', 'NEEDS_SERVICE', 'BROKEN', 'DISPOSED')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assets_salvage_not_above_cost check (salvage_value <= purchase_cost)
);

-- Monthly straight-line depreciation for one asset.
create or replace function public.asset_monthly_depreciation(p_asset_id uuid)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select round(
    greatest(a.purchase_cost - a.salvage_value, 0) / a.useful_life_months,
    2
  )
  from public.assets a
  where a.id = p_asset_id;
$$;

-- Current book value: cost minus accumulated depreciation.
create or replace function public.asset_book_value(p_asset_id uuid)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select greatest(a.purchase_cost - a.accumulated_depreciation, 0)
  from public.assets a
  where a.id = p_asset_id;
$$;

grant execute on function public.asset_monthly_depreciation(uuid) to authenticated, service_role;
grant execute on function public.asset_book_value(uuid) to authenticated, service_role;
