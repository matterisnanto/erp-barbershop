-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 4 of 9
-- Sales, CRM, commission, fraud control and quality control.
-- ============================================================================

-- ── 10. Customers & barber haircut notes ────────────────────────────────────
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name varchar(120) not null,
  phone varchar(30) unique not null,
  email varchar(120),
  loyalty_points int not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.barber_haircut_notes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  barber_id uuid not null references public.users (id) on delete cascade,
  notes text not null,
  photo_url text,
  created_at timestamptz not null default now()
);

-- ── 11. Tiered commission rules ─────────────────────────────────────────────
create table if not exists public.commission_tiers (
  id uuid primary key default gen_random_uuid(),
  name varchar(60) not null,
  role public.user_role not null default 'BARBER',
  min_revenue numeric(12, 2) not null default 0,
  max_revenue numeric(12, 2),
  commission_percentage numeric(5, 2) not null,
  bonus_amount numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  constraint commission_tiers_revenue_range
    check (max_revenue is null or max_revenue > min_revenue)
);

-- ── 12. Transactions & fraud control ────────────────────────────────────────
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  -- Client-generated GUID so offline PWA syncs stay idempotent.
  offline_id varchar(100) unique,
  invoice_number varchar(50) unique,
  branch_id uuid not null references public.branches (id) on delete cascade,
  cashier_id uuid not null references public.users (id),
  customer_id uuid references public.customers (id) on delete set null,
  subtotal_amount numeric(12, 2) not null default 0,
  tax_amount numeric(12, 2) not null default 0,
  total_amount numeric(12, 2) not null default 0,
  discount_amount numeric(12, 2) not null default 0,
  final_amount numeric(12, 2) not null default 0,
  payment_method public.payment_method not null default 'CASH',
  status public.transaction_status not null default 'COMPLETED',
  void_reason text,
  approved_by_manager_id uuid references public.users (id),
  is_synced_offline boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  product_id uuid not null references public.products (id),
  barber_id uuid references public.users (id) on delete set null,
  price numeric(12, 2) not null,
  commission_amount numeric(12, 2) not null default 0,
  quantity int not null default 1 check (quantity > 0)
);

-- ── 13. Cash reconciliations (shift handover) ───────────────────────────────
create table if not exists public.cash_reconciliations (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  cashier_id uuid not null references public.users (id),
  opening_amount numeric(12, 2) not null default 0,
  system_expected_amount numeric(12, 2) not null default 0,
  actual_physical_amount numeric(12, 2) not null default 0,
  discrepancy_amount numeric(12, 2) not null default 0,
  notes text,
  shift_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- ── 14. Audit log (append-only) ─────────────────────────────────────────────
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id) on delete set null,
  branch_id uuid references public.branches (id) on delete set null,
  action varchar(100) not null,
  entity_name varchar(50) not null,
  entity_id varchar(100),
  details jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

-- ── 15. Quality control ─────────────────────────────────────────────────────
create table if not exists public.customer_ratings (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  barber_id uuid not null references public.users (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  escalation_status varchar(30) not null default 'NONE',
  created_at timestamptz not null default now()
);

create table if not exists public.sop_inspections (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  inspector_id uuid not null references public.users (id),
  is_tools_sanitized boolean not null default true,
  is_towels_clean boolean not null default true,
  is_floor_clean boolean not null default true,
  notes text,
  photo_url text,
  created_at timestamptz not null default now()
);
