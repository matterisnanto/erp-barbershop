-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 2 of 9
-- Core master data: branches, users (auth extension), attendances,
-- product categories, products and per-branch inventory.
-- ============================================================================

-- ── 1. Branches ─────────────────────────────────────────────────────────────
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  code varchar(20) unique not null,
  name varchar(100) not null,
  city varchar(80),
  address text not null,
  phone varchar(30),
  latitude numeric(10, 8) not null,
  longitude numeric(11, 8) not null,
  radius_meters int not null default 50,
  open_time time not null default '09:00',
  close_time time not null default '21:00',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.branches.radius_meters is
  'Geofencing radius (metres) used to validate GPS attendance clock-in/out.';

-- ── 2. Users (extends auth.users) ───────────────────────────────────────────
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  branch_id uuid references public.branches (id) on delete set null,
  role public.user_role not null default 'BARBER',
  full_name varchar(120) not null,
  phone varchar(30),
  employee_code varchar(30),
  -- bcrypt hash of the 6-digit staff PIN. Never store the PIN in plain text.
  pin_code varchar(255),
  pin_updated_at timestamptz,
  pin_failed_attempts int not null default 0,
  pin_locked_until timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.users is
  'Staff profile mirroring auth.users, scoped to one branch for RLS isolation.';

-- ── 3. Attendances (GPS geofencing + selfie) ────────────────────────────────
create table if not exists public.attendances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  latitude numeric(10, 8) not null,
  longitude numeric(11, 8) not null,
  selfie_url text not null,
  is_within_radius boolean not null default true,
  status varchar(30) not null default 'PRESENT',
  created_at timestamptz not null default now()
);

-- ── 4. Product categories & products ────────────────────────────────────────
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null unique,
  description text
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories (id) on delete set null,
  name varchar(150) not null,
  sku varchar(50) unique not null,
  barcode varchar(50),
  type varchar(20) not null default 'SERVICE'
    check (type in ('SERVICE', 'RETAIL', 'CONSUMABLE')),
  cost_price numeric(12, 2) not null default 0,
  retail_price numeric(12, 2) not null default 0,
  commission_rate numeric(5, 2) not null default 0,
  duration_minutes int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── 5. Branch inventory ─────────────────────────────────────────────────────
create table if not exists public.branch_inventory (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  stock_qty numeric(12, 2) not null default 0,
  min_stock_alert int not null default 5,
  max_stock_target int not null default 50,
  unique (branch_id, product_id)
);
