-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 3 of 9
-- Supply chain: vendors, purchase orders, purchase returns (RTV) and
-- inter-branch stock transfers.
-- ============================================================================

-- ── 6. Vendors ──────────────────────────────────────────────────────────────
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name varchar(120) not null,
  contact_name varchar(100),
  phone varchar(30),
  email varchar(100),
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── 7. Purchase orders ──────────────────────────────────────────────────────
create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number varchar(50) unique not null,
  branch_id uuid not null references public.branches (id) on delete cascade,
  vendor_id uuid not null references public.vendors (id),
  status varchar(30) not null default 'DRAFT'
    check (status in ('DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED')),
  is_auto_generated boolean not null default false,
  total_amount numeric(12, 2) not null default 0,
  notes text,
  created_by uuid references public.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_cost numeric(12, 2) not null,
  received_qty numeric(12, 2) not null default 0
);

-- ── 8. Purchase returns / Return to Vendor (RTV) ────────────────────────────
create table if not exists public.purchase_returns (
  id uuid primary key default gen_random_uuid(),
  return_number varchar(50) unique not null,
  purchase_order_id uuid not null references public.purchase_orders (id),
  branch_id uuid not null references public.branches (id) on delete cascade,
  vendor_id uuid not null references public.vendors (id),
  status public.return_status not null default 'DRAFT',
  reason public.return_reason not null,
  proof_photo_url text,
  total_refund_amount numeric(12, 2) not null default 0,
  debit_note_number varchar(50),
  created_by uuid references public.users (id),
  approved_by uuid references public.users (id),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_return_items (
  id uuid primary key default gen_random_uuid(),
  purchase_return_id uuid not null references public.purchase_returns (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_cost numeric(12, 2) not null,
  total_cost numeric(12, 2) not null
);

-- ── 9. Inter-branch stock transfers ─────────────────────────────────────────
create table if not exists public.stock_transfers (
  id uuid primary key default gen_random_uuid(),
  transfer_number varchar(50) unique not null,
  source_branch_id uuid not null references public.branches (id) on delete cascade,
  target_branch_id uuid not null references public.branches (id) on delete cascade,
  requested_by uuid references public.users (id),
  approved_by uuid references public.users (id),
  status public.transfer_status not null default 'PENDING',
  notes text,
  shipped_at timestamptz,
  received_at timestamptz,
  created_at timestamptz not null default now(),
  constraint stock_transfers_different_branches
    check (source_branch_id <> target_branch_id)
);

create table if not exists public.stock_transfer_items (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references public.stock_transfers (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity numeric(12, 2) not null check (quantity > 0)
);
