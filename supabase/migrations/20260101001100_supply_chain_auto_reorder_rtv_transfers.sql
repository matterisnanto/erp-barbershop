-- ============================================================================
-- BarberX ERP · Phase 5 · Migration 12
-- Purchasing & supply chain:
--   · preferred vendor per product (what auto-reorder needs to know)
--   · per-branch document numbering (PO / RTV / debit note / transfer)
--   · Auto-Reorder Point: stock at or below min_stock_alert drafts a PO
--   · stock movement on sale (without it the reorder point is unreachable)
--   · goods receipt against a PO
--   · RTV approval: stock out + debit note + automatic journal
--   · inter-branch transfer pipeline with automatic stock mutation
--
-- Design rule for this whole migration: every mutation that touches stock or
-- the ledger happens here, never in the client. The browser may *request* a
-- transition; these functions decide it, check the quantities and post the
-- accounting entry in the same transaction.
--
-- Functions that read a single row declare scalar targets rather than a
-- `record`, because `SELECT ... INTO rec` leaves the record unassignable when
-- nothing matches and the field access then raises instead of returning null.
-- ============================================================================

-- ── 1. Schema additions ─────────────────────────────────────────────────────
-- Auto-reorder has to group low-stock products by supplier, and the schema had
-- no such link: `purchase_order_items` recorded what *was* ordered, but nothing
-- said who orders it. A single preferred vendor per product is enough for a
-- barbershop chain; a full vendor price list would be over-modelling here.
alter table public.products
  add column if not exists preferred_vendor_id uuid references public.vendors (id) on delete set null;

comment on column public.products.preferred_vendor_id is
  'Default supplier used by the Auto-Reorder Point when stock hits min_stock_alert.';

-- The RTV form collects a free-text explanation of the defect ("penyok saat
-- diterima"), which the DDL had nowhere to put.
alter table public.purchase_returns
  add column if not exists notes text;

comment on column public.purchase_returns.notes is
  'Free-text explanation supplied by the branch when the return is submitted.';

-- Reviewers record *why* they turned a return down (or what they verified when
-- approving). Without it the branch sees a rejection with no reason and simply
-- resubmits the same thing.
alter table public.purchase_returns
  add column if not exists review_note text;

comment on column public.purchase_returns.review_note is
  'Manager note written when the return is approved or rejected.';

create index if not exists idx_products_preferred_vendor
  on public.products (preferred_vendor_id) where preferred_vendor_id is not null;
create index if not exists idx_po_items_product
  on public.purchase_order_items (product_id);
create index if not exists idx_return_items_product
  on public.purchase_return_items (product_id);
create index if not exists idx_returns_po
  on public.purchase_returns (purchase_order_id);

-- ── 2. Document numbering ───────────────────────────────────────────────────
-- Same shape as next_invoice_number(): count + 1, with a UNIQUE column as the
-- real guarantee. Counting is not concurrency-proof, so the caller retries on a
-- 23505 collision rather than the sequence silently skipping.
create or replace function public.next_po_number(p_branch_id uuid)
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
  from public.purchase_orders po
  where po.branch_id = p_branch_id;

  return format('PO-%s-%s-%s', v_code, to_char(current_date, 'YYYYMMDD'),
                lpad(v_seq::text, 4, '0'));
end $$;

comment on function public.next_po_number(uuid) is
  'PO-<branch>-<yyyymmdd>-<nnnn>. purchase_orders.po_number is UNIQUE, so a concurrent collision is retried by the caller.';

create or replace function public.next_rtv_number(p_branch_id uuid)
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
  from public.purchase_returns pr
  where pr.branch_id = p_branch_id;

  return format('RTV-%s-%s-%s', v_code, to_char(current_date, 'YYYYMMDD'),
                lpad(v_seq::text, 4, '0'));
end $$;

create or replace function public.next_debit_note_number()
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_seq int;
begin
  select count(*) + 1 into v_seq
  from public.purchase_returns pr
  where pr.debit_note_number is not null;

  return format('DN-%s-%s', to_char(current_date, 'YYYYMM'), lpad(v_seq::text, 4, '0'));
end $$;

comment on function public.next_debit_note_number() is
  'Debit note (nota debet) issued when a purchase return is approved: DN-<yyyymm>-<nnnn>.';

create or replace function public.next_transfer_number(p_branch_id uuid)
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
  from public.stock_transfers st
  where st.source_branch_id = p_branch_id;

  return format('TRF-%s-%s-%s', v_code, to_char(current_date, 'YYYYMMDD'),
                lpad(v_seq::text, 4, '0'));
end $$;

-- ── 3. Auto-Reorder Point ───────────────────────────────────────────────────
-- Everything at or below its alert line, with the supplier and the quantity
-- needed to climb back to max_stock_target.
--
-- SECURITY DEFINER with an explicit `can_read_branch` gate in the WHERE clause:
-- the result is branch-scoped by this function itself rather than by hoping the
-- policies on the four joined tables happen to line up.
create or replace function public.reorder_candidates(p_branch_id uuid)
returns table (
  product_id uuid,
  product_name varchar,
  sku varchar,
  product_type varchar,
  stock_qty numeric,
  min_stock_alert int,
  max_stock_target int,
  preferred_vendor_id uuid,
  vendor_name varchar,
  suggested_qty numeric,
  has_open_po boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.name,
    p.sku,
    p.type,
    bi.stock_qty,
    bi.min_stock_alert,
    bi.max_stock_target,
    p.preferred_vendor_id,
    v.name,
    greatest(bi.max_stock_target - bi.stock_qty, 1)::numeric,
    exists (
      select 1
      from public.purchase_order_items poi
      join public.purchase_orders po on po.id = poi.purchase_order_id
      where poi.product_id = p.id
        and po.branch_id = p_branch_id
        and po.status in ('DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED')
    )
  from public.branch_inventory bi
  join public.products p on p.id = bi.product_id
  left join public.vendors v on v.id = p.preferred_vendor_id
  where bi.branch_id = p_branch_id
    and public.can_read_branch(p_branch_id)
    and p.is_active
    and p.type <> 'SERVICE'
    and bi.stock_qty <= bi.min_stock_alert
  order by (bi.stock_qty - bi.min_stock_alert) asc, p.name asc;
$$;

comment on function public.reorder_candidates(uuid) is
  'Retail/consumable lines at or below min_stock_alert, with supplier and the order-up-to-max quantity.';

/**
 * Creates one DRAFT purchase order per supplier for everything below its alert
 * line, and reports what it could not order and why.
 *
 * Deliberately has no permission check: it is called both by the manager-facing
 * RPC below and by a trigger that fires from an ordinary sale. The public
 * wrapper owns the authorisation.
 *
 * Idempotent in the way that matters: a product already sitting on an open PO
 * is skipped, so running this twice does not stack duplicate drafts.
 */
create or replace function public.create_auto_reorder_drafts(p_branch_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_created jsonb := '[]'::jsonb;
  v_skipped jsonb := '[]'::jsonb;
  v_vendor record;
  v_po_id uuid;
  v_po_number text;
  v_total numeric;
  v_line_count int;
begin
  -- Snapshot what cannot be ordered *before* creating anything. Computing this
  -- afterwards would list the products this very run just ordered as
  -- "SUDAH_ADA_PO_TERBUKA", because `reorder_candidates` would then see the new
  -- PO lines.
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'product_name', c.product_name,
      'sku', c.sku,
      'stock_qty', c.stock_qty,
      'min_stock_alert', c.min_stock_alert,
      'reason', case
        when c.preferred_vendor_id is null then 'VENDOR_BELUM_DIPETAKAN'
        else 'SUDAH_ADA_PO_TERBUKA'
      end
    )
    order by c.product_name
  ), '[]'::jsonb)
  into v_skipped
  from public.reorder_candidates(p_branch_id) c
  where c.preferred_vendor_id is null or c.has_open_po;

  for v_vendor in
    select
      c.preferred_vendor_id as vendor_id,
      max(c.vendor_name) as vendor_name,
      jsonb_agg(
        jsonb_build_object(
          'product_id', c.product_id,
          'product_name', c.product_name,
          'sku', c.sku,
          'quantity', c.suggested_qty
        )
        order by c.product_name
      ) as lines
    from public.reorder_candidates(p_branch_id) c
    where c.preferred_vendor_id is not null
      and not c.has_open_po
    group by c.preferred_vendor_id
  loop
    v_po_number := public.next_po_number(p_branch_id);
    v_line_count := jsonb_array_length(v_vendor.lines);

    insert into public.purchase_orders
      (po_number, branch_id, vendor_id, status, is_auto_generated, notes, created_by)
    values (
      v_po_number,
      p_branch_id,
      v_vendor.vendor_id,
      'DRAFT',
      true,
      'Dibuat otomatis oleh Auto-Reorder Point: stok menyentuh min_stock_alert.',
      auth.uid()
    )
    returning id into v_po_id;

    insert into public.purchase_order_items
      (purchase_order_id, product_id, quantity, unit_cost)
    select
      v_po_id,
      p.id,
      (line ->> 'quantity')::numeric,
      p.cost_price
    from jsonb_array_elements(v_vendor.lines) as line
    join public.products p on p.id = (line ->> 'product_id')::uuid;

    select coalesce(sum(poi.quantity * poi.unit_cost), 0) into v_total
    from public.purchase_order_items poi
    where poi.purchase_order_id = v_po_id;

    update public.purchase_orders
       set total_amount = v_total
     where id = v_po_id;

    perform public.log_audit(
      auth.uid(), p_branch_id, 'AUTO_REORDER_PO_CREATED', 'purchase_orders',
      v_po_id::text,
      jsonb_build_object(
        'po_number', v_po_number,
        'vendor_id', v_vendor.vendor_id,
        'vendor_name', v_vendor.vendor_name,
        'line_count', v_line_count,
        'total_amount', v_total
      )
    );

    v_created := v_created || jsonb_build_object(
      'purchase_order_id', v_po_id,
      'po_number', v_po_number,
      'vendor_name', v_vendor.vendor_name,
      'line_count', v_line_count,
      'total_amount', v_total
    );
  end loop;

  return jsonb_build_object('created', v_created, 'skipped', v_skipped);
end $$;

/** Manager-facing wrapper: authorises, then delegates. */
create or replace function public.generate_auto_reorder_pos(p_branch_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_branch_id is null then
    raise exception 'Cabang tidak ditentukan';
  end if;

  if not public.can_manage_branch(p_branch_id) then
    raise exception 'Hanya manager cabang yang boleh membuat PO otomatis';
  end if;

  return public.create_auto_reorder_drafts(p_branch_id);
end $$;

/**
 * Fires when stock crosses its alert line going *down*.
 *
 * Only the crossing, not every movement: otherwise each subsequent sale during
 * the same shortage would re-run the sweep. The generation is exception-guarded
 * because this runs inside a cashier's sale — a purchasing problem must never
 * roll back a sale that has already taken the customer's money.
 */
create or replace function public.trigger_auto_reorder_on_low_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.stock_qty <= new.min_stock_alert
     and old.stock_qty > old.min_stock_alert then
    begin
      perform public.create_auto_reorder_drafts(new.branch_id);
    exception
      when others then
        -- Replenishment is best effort; the stock movement is not.
        null;
    end;
  end if;

  return new;
end $$;

drop trigger if exists trg_branch_inventory_auto_reorder on public.branch_inventory;
create trigger trg_branch_inventory_auto_reorder
  after update of stock_qty on public.branch_inventory
  for each row execute function public.trigger_auto_reorder_on_low_stock();

-- ── 4. Stock movement on sale ───────────────────────────────────────────────
-- The POS sync only ever *read* branch_inventory, so selling retail never
-- reduced stock and the reorder point could never be reached through normal
-- trading. This is the other half of the rule.
--
-- Safe to run once per line: `pushChildRows` only inserts transaction_items when
-- the transaction has none yet.
--
-- Known limitation: a later VOID or REFUND does not put the goods back. That
-- belongs with a proper restock-on-refund flow, not in a purchasing migration.
create or replace function public.apply_sale_stock_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch uuid;
  v_type varchar(20);
begin
  select t.branch_id into v_branch
  from public.transactions t
  where t.id = new.transaction_id;

  if v_branch is null then
    return new;
  end if;

  select p.type into v_type
  from public.products p
  where p.id = new.product_id;

  -- Services carry no stock.
  if v_type is null or v_type = 'SERVICE' then
    return new;
  end if;

  insert into public.branch_inventory
    (branch_id, product_id, stock_qty, min_stock_alert, max_stock_target)
  values (
    v_branch,
    new.product_id,
    -new.quantity,
    case when v_type = 'RETAIL' then 6 else 4 end,
    60
  )
  on conflict (branch_id, product_id)
  do update set stock_qty = public.branch_inventory.stock_qty - new.quantity;

  return new;
end $$;

drop trigger if exists trg_transaction_items_stock on public.transaction_items;
create trigger trg_transaction_items_stock
  after insert on public.transaction_items
  for each row execute function public.apply_sale_stock_movement();

-- ── 5. Purchase orders: create, issue, receive ──────────────────────────────
/**
 * Creates a manual PO from a JSON line array:
 *   [{"product_id": "...", "quantity": 12, "unit_cost": 38000}, ...]
 * Unit cost falls back to the product's cost price when omitted.
 */
create or replace function public.create_purchase_order(
  p_branch_id uuid,
  p_vendor_id uuid,
  p_notes text,
  p_lines jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po_id uuid;
  v_po_number text;
  v_total numeric;
  v_line_count int;
  v_inserted int;
begin
  if not public.can_manage_branch(p_branch_id) then
    raise exception 'Hanya manager cabang yang boleh membuat Purchase Order';
  end if;

  if p_vendor_id is null then
    raise exception 'Vendor wajib dipilih';
  end if;

  if not exists (select 1 from public.vendors v where v.id = p_vendor_id and v.is_active) then
    raise exception 'Vendor tidak ditemukan atau tidak aktif';
  end if;

  v_line_count := coalesce(jsonb_array_length(p_lines), 0);

  if v_line_count = 0 then
    raise exception 'Purchase Order harus memiliki minimal satu baris barang';
  end if;

  v_po_number := public.next_po_number(p_branch_id);

  insert into public.purchase_orders
    (po_number, branch_id, vendor_id, status, is_auto_generated, notes, created_by)
  values (v_po_number, p_branch_id, p_vendor_id, 'DRAFT', false,
          nullif(trim(coalesce(p_notes, '')), ''), auth.uid())
  returning id into v_po_id;

  insert into public.purchase_order_items
    (purchase_order_id, product_id, quantity, unit_cost)
  select
    v_po_id,
    p.id,
    (line ->> 'quantity')::numeric,
    coalesce((line ->> 'unit_cost')::numeric, p.cost_price)
  from jsonb_array_elements(p_lines) as line
  join public.products p on p.id = (line ->> 'product_id')::uuid
  where coalesce((line ->> 'quantity')::numeric, 0) > 0;

  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    raise exception 'Tidak ada baris Purchase Order yang valid';
  end if;

  select coalesce(sum(poi.quantity * poi.unit_cost), 0) into v_total
  from public.purchase_order_items poi
  where poi.purchase_order_id = v_po_id;

  update public.purchase_orders
     set total_amount = v_total
   where id = v_po_id;

  perform public.log_audit(
    auth.uid(), p_branch_id, 'PURCHASE_ORDER_CREATED', 'purchase_orders',
    v_po_id::text,
    jsonb_build_object('po_number', v_po_number, 'vendor_id', p_vendor_id,
                       'line_count', v_inserted, 'total_amount', v_total)
  );

  return jsonb_build_object(
    'purchase_order_id', v_po_id,
    'po_number', v_po_number,
    'total_amount', v_total,
    'line_count', v_inserted
  );
end $$;

/** Moves a draft PO to ORDERED (i.e. sent to the vendor). */
create or replace function public.issue_purchase_order(p_po_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po_number varchar(50);
  v_branch_id uuid;
  v_status varchar(30);
begin
  select po.po_number, po.branch_id, po.status
    into v_po_number, v_branch_id, v_status
  from public.purchase_orders po
  where po.id = p_po_id;

  if v_branch_id is null then
    raise exception 'Purchase Order tidak ditemukan';
  end if;

  if not public.can_manage_branch(v_branch_id) then
    raise exception 'Hanya manager cabang yang boleh menerbitkan Purchase Order';
  end if;

  if v_status <> 'DRAFT' then
    raise exception 'Hanya PO berstatus DRAFT yang dapat diterbitkan (status saat ini %)',
      v_status;
  end if;

  if not exists (
    select 1 from public.purchase_order_items poi where poi.purchase_order_id = p_po_id
  ) then
    raise exception 'Purchase Order belum memiliki baris barang';
  end if;

  update public.purchase_orders
     set status = 'ORDERED'
   where id = p_po_id;

  perform public.log_audit(
    auth.uid(), v_branch_id, 'PURCHASE_ORDER_ISSUED', 'purchase_orders',
    p_po_id::text, jsonb_build_object('po_number', v_po_number, 'from', v_status)
  );

  return jsonb_build_object('purchase_order_id', p_po_id, 'po_number', v_po_number,
                            'status', 'ORDERED');
end $$;

/**
 * Records goods receipt and puts the quantities on the shelf.
 *
 * `p_receipts` is `[{"item_id": "...", "quantity": 10}, ...]`. Each line is
 * capped at what is still outstanding, and the PO lands on PARTIALLY_RECEIVED
 * or RECEIVED by itself — the caller never sets the status.
 */
create or replace function public.receive_purchase_order(p_po_id uuid, p_receipts jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po_number varchar(50);
  v_branch_id uuid;
  v_status varchar(30);
  v_receipt record;
  v_item_id uuid;
  v_product_id uuid;
  v_ordered_qty numeric;
  v_received_qty numeric;
  v_product_type varchar(20);
  v_outstanding numeric;
  v_any_received boolean := false;
  v_all_received boolean;
  v_next_status varchar(30);
begin
  select po.po_number, po.branch_id, po.status
    into v_po_number, v_branch_id, v_status
  from public.purchase_orders po
  where po.id = p_po_id;

  if v_branch_id is null then
    raise exception 'Purchase Order tidak ditemukan';
  end if;

  if not public.can_operate_branch(v_branch_id) then
    raise exception 'Hanya staf cabang pemilik PO yang boleh menerima barang';
  end if;

  if v_status not in ('ORDERED', 'PARTIALLY_RECEIVED') then
    raise exception 'PO berstatus % tidak dapat diterima', v_status;
  end if;

  if coalesce(jsonb_array_length(p_receipts), 0) = 0 then
    raise exception 'Tidak ada baris penerimaan yang dikirim';
  end if;

  for v_receipt in
    select
      (line ->> 'item_id')::uuid as item_id,
      (line ->> 'quantity')::numeric as quantity
    from jsonb_array_elements(p_receipts) as line
  loop
    if v_receipt.quantity is null or v_receipt.quantity <= 0 then
      continue;
    end if;

    select poi.id, poi.product_id, poi.quantity, poi.received_qty, p.type
      into v_item_id, v_product_id, v_ordered_qty, v_received_qty, v_product_type
    from public.purchase_order_items poi
    join public.products p on p.id = poi.product_id
    where poi.id = v_receipt.item_id
      and poi.purchase_order_id = p_po_id;

    if v_item_id is null then
      raise exception 'Baris PO % tidak ditemukan pada PO ini', v_receipt.item_id;
    end if;

    v_outstanding := v_ordered_qty - v_received_qty;

    if v_receipt.quantity > v_outstanding then
      raise exception 'Penerimaan melebihi sisa pesanan untuk satu baris: sisa %, diminta %',
        v_outstanding, v_receipt.quantity;
    end if;

    update public.purchase_order_items
       set received_qty = received_qty + v_receipt.quantity
     where id = v_item_id;

    -- Services never carry stock; PO lines are retail/consumable in practice,
    -- but guard anyway so the inventory figure stays meaningful.
    if v_product_type <> 'SERVICE' then
      insert into public.branch_inventory
        (branch_id, product_id, stock_qty, min_stock_alert, max_stock_target)
      values (
        v_branch_id,
        v_product_id,
        v_receipt.quantity,
        case when v_product_type = 'RETAIL' then 6 else 4 end,
        60
      )
      on conflict (branch_id, product_id)
      do update set stock_qty = public.branch_inventory.stock_qty + v_receipt.quantity;
    end if;

    v_any_received := true;
  end loop;

  if not v_any_received then
    raise exception 'Tidak ada jumlah penerimaan yang valid';
  end if;

  select bool_and(poi.received_qty >= poi.quantity) into v_all_received
  from public.purchase_order_items poi
  where poi.purchase_order_id = p_po_id;

  v_next_status := case when coalesce(v_all_received, false)
                        then 'RECEIVED' else 'PARTIALLY_RECEIVED' end;

  update public.purchase_orders
     set status = v_next_status
   where id = p_po_id;

  perform public.log_audit(
    auth.uid(), v_branch_id, 'PURCHASE_ORDER_RECEIVED', 'purchase_orders',
    p_po_id::text,
    jsonb_build_object('po_number', v_po_number, 'status', v_next_status)
  );

  return jsonb_build_object(
    'purchase_order_id', p_po_id,
    'po_number', v_po_number,
    'status', v_next_status
  );
end $$;

/**
 * PO lines that can still be returned: received minus what a live return has
 * already claimed. This is what the RTV form picks from, and `create_...` below
 * re-runs the same arithmetic — so the UI cannot over-return even if it tried.
 */
create or replace function public.returnable_po_lines(p_po_id uuid)
returns table (
  item_id uuid,
  product_id uuid,
  product_name varchar,
  sku varchar,
  product_type varchar,
  unit_cost numeric,
  received_qty numeric,
  returned_qty numeric,
  returnable_qty numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with claimed as (
    select pri.product_id, sum(pri.quantity) as quantity
    from public.purchase_return_items pri
    join public.purchase_returns pr on pr.id = pri.purchase_return_id
    where pr.purchase_order_id = p_po_id
      and pr.status in ('PENDING_APPROVAL', 'APPROVED', 'SHIPPED', 'COMPLETED')
    group by pri.product_id
  )
  select
    poi.id,
    p.id,
    p.name,
    p.sku,
    p.type,
    poi.unit_cost,
    poi.received_qty,
    coalesce(c.quantity, 0),
    poi.received_qty - coalesce(c.quantity, 0)
  from public.purchase_order_items poi
  join public.products p on p.id = poi.product_id
  join public.purchase_orders po on po.id = poi.purchase_order_id
  left join claimed c on c.product_id = poi.product_id
  where poi.purchase_order_id = p_po_id
    and public.can_read_branch(po.branch_id)
  order by p.name;
$$;

-- ── 6. RTV: create, approve, post ───────────────────────────────────────────
/** Keeps the header total in step with its lines while the return is editable. */
create or replace function public.sync_purchase_return_total()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_return_id uuid;
  v_total numeric;
begin
  if tg_op = 'DELETE' then
    v_return_id := old.purchase_return_id;
  else
    v_return_id := new.purchase_return_id;
  end if;

  select coalesce(sum(pri.total_cost), 0) into v_total
  from public.purchase_return_items pri
  where pri.purchase_return_id = v_return_id;

  update public.purchase_returns
     set total_refund_amount = v_total
   where id = v_return_id
     and status in ('DRAFT', 'PENDING_APPROVAL');

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end $$;

drop trigger if exists trg_purchase_return_items_total on public.purchase_return_items;
create trigger trg_purchase_return_items_total
  after insert or update or delete on public.purchase_return_items
  for each row execute function public.sync_purchase_return_total();

/** Derives `total_cost` server-side so a client cannot inflate the refund. */
create or replace function public.set_purchase_return_item_total()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.total_cost := round(new.quantity * new.unit_cost, 2);
  return new;
end $$;

drop trigger if exists trg_purchase_return_items_total_cost on public.purchase_return_items;
create trigger trg_purchase_return_items_total_cost
  before insert or update on public.purchase_return_items
  for each row execute function public.set_purchase_return_item_total();

/**
 * Creates a defective/wrong-item return against a received PO.
 *
 * p_lines is `[{"item_id": "...", "quantity": 2}, ...]`. Quantities are checked
 * against `returnable_po_lines`, unit cost comes from the PO line (never from
 * the client), and the return opens as PENDING_APPROVAL.
 */
create or replace function public.create_purchase_return(
  p_branch_id uuid,
  p_po_id uuid,
  p_reason public.return_reason,
  p_proof_photo_url text,
  p_notes text,
  p_lines jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po_number varchar(50);
  v_po_branch_id uuid;
  v_vendor_id uuid;
  v_po_status varchar(30);
  v_return_id uuid;
  v_return_number text;
  v_line record;
  v_item_id uuid;
  v_product_id uuid;
  v_unit_cost numeric;
  v_returnable_qty numeric;
  v_product_name varchar(150);
  v_total numeric;
  v_line_count int := 0;
begin
  if not public.can_manage_branch(p_branch_id) then
    raise exception 'Hanya manager cabang yang boleh mengajukan retur pembelian';
  end if;

  select po.po_number, po.branch_id, po.vendor_id, po.status
    into v_po_number, v_po_branch_id, v_vendor_id, v_po_status
  from public.purchase_orders po
  where po.id = p_po_id;

  if v_po_branch_id is null then
    raise exception 'Purchase Order tidak ditemukan';
  end if;

  if v_po_branch_id <> p_branch_id then
    raise exception 'Purchase Order bukan milik cabang ini';
  end if;

  if v_po_status not in ('RECEIVED', 'PARTIALLY_RECEIVED') then
    raise exception 'Retur hanya dapat diajukan untuk PO yang sudah diterima (status saat ini %)',
      v_po_status;
  end if;

  if coalesce(jsonb_array_length(p_lines), 0) = 0 then
    raise exception 'Pilih minimal satu baris barang yang akan diretur';
  end if;

  if p_proof_photo_url is null or length(trim(p_proof_photo_url)) = 0 then
    raise exception 'Foto bukti kondisi barang wajib diunggah';
  end if;

  v_return_number := public.next_rtv_number(p_branch_id);

  insert into public.purchase_returns
    (return_number, purchase_order_id, branch_id, vendor_id, status, reason,
     proof_photo_url, notes, created_by)
  values (
    v_return_number, p_po_id, p_branch_id, v_vendor_id,
    'PENDING_APPROVAL'::public.return_status, p_reason,
    p_proof_photo_url, nullif(trim(coalesce(p_notes, '')), ''), auth.uid()
  )
  returning id into v_return_id;

  for v_line in
    select
      (line ->> 'item_id')::uuid as item_id,
      (line ->> 'quantity')::numeric as quantity
    from jsonb_array_elements(p_lines) as line
  loop
    if v_line.quantity is null or v_line.quantity <= 0 then
      continue;
    end if;

    select rl.item_id, rl.product_id, rl.unit_cost, rl.returnable_qty, rl.product_name
      into v_item_id, v_product_id, v_unit_cost, v_returnable_qty, v_product_name
    from public.returnable_po_lines(p_po_id) rl
    where rl.item_id = v_line.item_id;

    if v_item_id is null then
      raise exception 'Baris PO % tidak ditemukan pada PO ini', v_line.item_id;
    end if;

    if v_line.quantity > v_returnable_qty then
      raise exception 'Jumlah retur melebihi sisa yang dapat diretur untuk %: sisa %, diminta %',
        v_product_name, v_returnable_qty, v_line.quantity;
    end if;

    insert into public.purchase_return_items
      (purchase_return_id, product_id, quantity, unit_cost, total_cost)
    values (
      v_return_id, v_product_id, v_line.quantity,
      v_unit_cost, round(v_line.quantity * v_unit_cost, 2)
    );

    v_line_count := v_line_count + 1;
  end loop;

  if v_line_count = 0 then
    raise exception 'Tidak ada jumlah retur yang valid';
  end if;

  select coalesce(sum(pri.total_cost), 0) into v_total
  from public.purchase_return_items pri
  where pri.purchase_return_id = v_return_id;

  update public.purchase_returns
     set total_refund_amount = v_total
   where id = v_return_id;

  perform public.log_audit(
    auth.uid(), p_branch_id, 'PURCHASE_RETURN_SUBMITTED', 'purchase_returns',
    v_return_id::text,
    jsonb_build_object(
      'return_number', v_return_number,
      'po_number', v_po_number,
      'reason', p_reason,
      'line_count', v_line_count,
      'total_refund_amount', v_total,
      'notes', p_notes
    )
  );

  return jsonb_build_object(
    'purchase_return_id', v_return_id,
    'return_number', v_return_number,
    'total_refund_amount', v_total,
    'line_count', v_line_count
  );
end $$;

/** Legal status transitions for a return. */
create or replace function public.guard_purchase_return_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_line_count int;
  v_total numeric;
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'DRAFT' and new.status in ('PENDING_APPROVAL', 'APPROVED', 'REJECTED'))
      or (old.status = 'PENDING_APPROVAL' and new.status in ('APPROVED', 'REJECTED'))
      or (old.status = 'APPROVED' and new.status in ('SHIPPED', 'COMPLETED'))
      or (old.status = 'SHIPPED' and new.status = 'COMPLETED')
    ) then
      raise exception 'Transisi status retur % → % tidak diizinkan', old.status, new.status;
    end if;
  end if;

  if new.status = 'APPROVED' and old.status is distinct from 'APPROVED' then
    select count(*), coalesce(sum(pri.total_cost), 0)
      into v_line_count, v_total
    from public.purchase_return_items pri
    where pri.purchase_return_id = new.id;

    if v_line_count = 0 then
      raise exception 'Retur belum memiliki baris barang';
    end if;

    if v_total <= 0 then
      raise exception 'Total retur nol; periksa harga satuan baris retur';
    end if;

    -- Authority: recomputed here, never taken from the client's payload.
    new.total_refund_amount := v_total;
    new.debit_note_number := coalesce(new.debit_note_number, public.next_debit_note_number());
    new.approved_at := coalesce(new.approved_at, now());
    new.approved_by := coalesce(new.approved_by, auth.uid());
  end if;

  return new;
end $$;

drop trigger if exists trg_guard_purchase_return_transition on public.purchase_returns;
create trigger trg_guard_purchase_return_transition
  before update on public.purchase_returns
  for each row execute function public.guard_purchase_return_transition();

/**
 * On approval: the goods leave the branch, and the accounting entry is posted.
 *
 *   Debit  Utang Usaha             (2-1000)   full return value
 *   Credit Persediaan Retail       (1-1300)   retail lines
 *   Credit Persediaan Consumable   (1-1310)   consumable lines
 *
 * Splitting the credit matters: consumables sit in their own inventory account,
 * and posting them together would quietly misstate both balances.
 */
create or replace function public.apply_purchase_return_effects()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_line record;
  v_available numeric;
  v_retail_total numeric := 0;
  v_consumable_total numeric := 0;
  v_total numeric;
  v_entry_id uuid;
  v_payable_account uuid;
  v_retail_account uuid;
  v_consumable_account uuid;
begin
  if new.status <> 'APPROVED' or old.status = 'APPROVED' then
    return new;
  end if;

  -- 1. Stock out, with an availability check.
  for v_line in
    select pri.product_id, pri.quantity
    from public.purchase_return_items pri
    where pri.purchase_return_id = new.id
  loop
    select bi.stock_qty into v_available
    from public.branch_inventory bi
    where bi.branch_id = new.branch_id
      and bi.product_id = v_line.product_id;

    if v_available is null then
      raise exception 'Tidak ada catatan stok cabang untuk produk yang diretur';
    end if;

    if v_available < v_line.quantity then
      raise exception 'Stok tidak cukup untuk retur: tersedia %, diminta %',
        v_available, v_line.quantity;
    end if;

    update public.branch_inventory
       set stock_qty = stock_qty - v_line.quantity
     where branch_id = new.branch_id
       and product_id = v_line.product_id;
  end loop;

  -- 2. Split the credit side by inventory account.
  select
    coalesce(sum(case when p.type = 'CONSUMABLE' then pri.total_cost else 0 end), 0),
    coalesce(sum(case when p.type = 'CONSUMABLE' then 0 else pri.total_cost end), 0)
    into v_consumable_total, v_retail_total
  from public.purchase_return_items pri
  join public.products p on p.id = pri.product_id
  where pri.purchase_return_id = new.id;

  v_total := v_retail_total + v_consumable_total;

  select id into v_payable_account from public.chart_of_accounts where code = '2-1000';
  select id into v_retail_account from public.chart_of_accounts where code = '1-1300';
  select id into v_consumable_account from public.chart_of_accounts where code = '1-1310';

  if v_payable_account is null or v_retail_account is null then
    raise exception 'Akun 2-1000 (Utang Usaha) dan 1-1300 (Persediaan Retail) wajib ada di chart_of_accounts';
  end if;

  -- 3. Post the journal.
  insert into public.journal_entries
    (branch_id, entry_date, description, reference, source, total_debit, total_credit)
  values (
    new.branch_id,
    current_date,
    'Retur pembelian ' || new.return_number || ' ke vendor',
    coalesce(new.debit_note_number, new.return_number),
    'PURCHASE_RETURN',
    v_total,
    v_total
  )
  returning id into v_entry_id;

  insert into public.journal_items (journal_entry_id, account_id, debit, credit)
  values (v_entry_id, v_payable_account, v_total, 0);

  if v_retail_total > 0 then
    insert into public.journal_items (journal_entry_id, account_id, debit, credit)
    values (v_entry_id, v_retail_account, 0, v_retail_total);
  end if;

  if v_consumable_total > 0 then
    insert into public.journal_items (journal_entry_id, account_id, debit, credit)
    values (
      v_entry_id,
      coalesce(v_consumable_account, v_retail_account),
      0,
      v_consumable_total
    );
  end if;

  perform public.log_audit(
    new.approved_by, new.branch_id, 'PURCHASE_RETURN_APPROVED', 'purchase_returns',
    new.id::text,
    jsonb_build_object(
      'return_number', new.return_number,
      'debit_note_number', new.debit_note_number,
      'total_refund_amount', v_total,
      'journal_entry_id', v_entry_id,
      'debit_account', '2-1000',
      'credit_accounts', jsonb_build_array(
        case when v_retail_total > 0 then '1-1300' end,
        case when v_consumable_total > 0 then '1-1310' end
      )
    )
  );

  return new;
end $$;

drop trigger if exists trg_apply_purchase_return_effects on public.purchase_returns;
create trigger trg_apply_purchase_return_effects
  after update on public.purchase_returns
  for each row execute function public.apply_purchase_return_effects();

-- ── 7. Inter-branch transfers ───────────────────────────────────────────────
create or replace function public.create_stock_transfer(
  p_source_branch_id uuid,
  p_target_branch_id uuid,
  p_notes text,
  p_lines jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_transfer_id uuid;
  v_transfer_number text;
  v_line_count int := 0;
  v_line record;
  v_available numeric;
  v_product_name varchar(150);
begin
  if not public.can_manage_branch(p_source_branch_id) then
    raise exception 'Hanya manager cabang asal yang boleh mengajukan transfer stok';
  end if;

  if p_target_branch_id is null then
    raise exception 'Cabang tujuan wajib dipilih';
  end if;

  if p_source_branch_id = p_target_branch_id then
    raise exception 'Cabang asal dan tujuan tidak boleh sama';
  end if;

  if not exists (
    select 1 from public.branches b where b.id = p_target_branch_id and b.is_active
  ) then
    raise exception 'Cabang tujuan tidak ditemukan atau tidak aktif';
  end if;

  if coalesce(jsonb_array_length(p_lines), 0) = 0 then
    raise exception 'Pilih minimal satu barang untuk ditransfer';
  end if;

  v_transfer_number := public.next_transfer_number(p_source_branch_id);

  insert into public.stock_transfers
    (transfer_number, source_branch_id, target_branch_id, requested_by, status, notes)
  values (
    v_transfer_number, p_source_branch_id, p_target_branch_id, auth.uid(),
    'PENDING'::public.transfer_status, nullif(trim(coalesce(p_notes, '')), '')
  )
  returning id into v_transfer_id;

  for v_line in
    select
      (line ->> 'product_id')::uuid as product_id,
      (line ->> 'quantity')::numeric as quantity
    from jsonb_array_elements(p_lines) as line
  loop
    if v_line.quantity is null or v_line.quantity <= 0 then
      continue;
    end if;

    select bi.stock_qty, p.name into v_available, v_product_name
    from public.branch_inventory bi
    join public.products p on p.id = bi.product_id
    where bi.branch_id = p_source_branch_id
      and bi.product_id = v_line.product_id;

    if v_available is null then
      raise exception 'Barang tidak terdaftar pada inventaris cabang asal';
    end if;

    -- Checked now for a fast, useful error; re-checked authoritatively when the
    -- goods actually leave, because stock can move in between.
    if v_available < v_line.quantity then
      raise exception 'Stok % tidak cukup: tersedia %, diminta %',
        coalesce(v_product_name, 'barang'), v_available, v_line.quantity;
    end if;

    insert into public.stock_transfer_items (transfer_id, product_id, quantity)
    values (v_transfer_id, v_line.product_id, v_line.quantity);

    v_line_count := v_line_count + 1;
  end loop;

  if v_line_count = 0 then
    raise exception 'Tidak ada jumlah transfer yang valid';
  end if;

  perform public.log_audit(
    auth.uid(), p_source_branch_id, 'STOCK_TRANSFER_REQUESTED', 'stock_transfers',
    v_transfer_id::text,
    jsonb_build_object(
      'transfer_number', v_transfer_number,
      'target_branch_id', p_target_branch_id,
      'line_count', v_line_count
    )
  );

  return jsonb_build_object(
    'transfer_id', v_transfer_id,
    'transfer_number', v_transfer_number,
    'line_count', v_line_count,
    'status', 'PENDING'
  );
end $$;

/** The approval pipeline: PENDING → APPROVED → SHIPPED → RECEIVED. */
create or replace function public.guard_stock_transfer_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'PENDING' and new.status in ('APPROVED', 'REJECTED'))
      or (old.status = 'APPROVED' and new.status in ('SHIPPED', 'REJECTED'))
      or (old.status = 'SHIPPED' and new.status = 'RECEIVED')
    ) then
      raise exception 'Transisi status transfer % → % tidak diizinkan', old.status, new.status;
    end if;

    if new.status = 'APPROVED' then
      new.approved_by := coalesce(new.approved_by, auth.uid());
    elsif new.status = 'SHIPPED' then
      new.shipped_at := coalesce(new.shipped_at, now());
    elsif new.status = 'RECEIVED' then
      new.received_at := coalesce(new.received_at, now());
    end if;
  end if;

  return new;
end $$;

drop trigger if exists trg_guard_stock_transfer_transition on public.stock_transfers;
create trigger trg_guard_stock_transfer_transition
  before update on public.stock_transfers
  for each row execute function public.guard_stock_transfer_transition();

/**
 * Automatic stock mutation for a transfer.
 *
 *   SHIPPED  → source branch loses the goods
 *   RECEIVED → target branch gains them
 *
 * Split across the two steps on purpose: in between, the goods are in transit
 * and belong to neither branch's on-hand figure. It also means a shortage is
 * caught at shipping — the last moment the source branch can still react.
 */
create or replace function public.apply_stock_transfer_effects()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_line record;
  v_available numeric;
  v_line_count int;
begin
  if new.status = 'SHIPPED' and old.status is distinct from 'SHIPPED' then
    select count(*) into v_line_count
    from public.stock_transfer_items sti
    where sti.transfer_id = new.id;

    if v_line_count = 0 then
      raise exception 'Transfer belum memiliki baris barang';
    end if;

    for v_line in
      select sti.product_id, sti.quantity, p.name
      from public.stock_transfer_items sti
      join public.products p on p.id = sti.product_id
      where sti.transfer_id = new.id
    loop
      select bi.stock_qty into v_available
      from public.branch_inventory bi
      where bi.branch_id = new.source_branch_id
        and bi.product_id = v_line.product_id;

      if v_available is null or v_available < v_line.quantity then
        raise exception 'Stok % di cabang asal tinggal %; tidak cukup untuk mengirim %',
          v_line.name, coalesce(v_available, 0), v_line.quantity;
      end if;

      update public.branch_inventory
         set stock_qty = stock_qty - v_line.quantity
       where branch_id = new.source_branch_id
         and product_id = v_line.product_id;
    end loop;

    perform public.log_audit(
      auth.uid(), new.source_branch_id, 'STOCK_TRANSFER_SHIPPED', 'stock_transfers',
      new.id::text,
      jsonb_build_object(
        'transfer_number', new.transfer_number,
        'target_branch_id', new.target_branch_id,
        'line_count', v_line_count,
        'stock_effect', 'SOURCE_DECREMENTED'
      )
    );
  end if;

  if new.status = 'RECEIVED' and old.status is distinct from 'RECEIVED' then
    for v_line in
      select sti.product_id, sti.quantity, p.type
      from public.stock_transfer_items sti
      join public.products p on p.id = sti.product_id
      where sti.transfer_id = new.id
    loop
      if v_line.type = 'SERVICE' then
        continue;
      end if;

      insert into public.branch_inventory
        (branch_id, product_id, stock_qty, min_stock_alert, max_stock_target)
      values (
        new.target_branch_id,
        v_line.product_id,
        v_line.quantity,
        case when v_line.type = 'RETAIL' then 6 else 4 end,
        60
      )
      on conflict (branch_id, product_id)
      do update set stock_qty = public.branch_inventory.stock_qty + v_line.quantity;
    end loop;

    perform public.log_audit(
      auth.uid(), new.target_branch_id, 'STOCK_TRANSFER_RECEIVED', 'stock_transfers',
      new.id::text,
      jsonb_build_object(
        'transfer_number', new.transfer_number,
        'source_branch_id', new.source_branch_id,
        'stock_effect', 'TARGET_INCREMENTED'
      )
    );
  end if;

  return new;
end $$;

drop trigger if exists trg_apply_stock_transfer_effects on public.stock_transfers;
create trigger trg_apply_stock_transfer_effects
  after update on public.stock_transfers
  for each row execute function public.apply_stock_transfer_effects();

-- ── 8. Grants ───────────────────────────────────────────────────────────────
grant execute on function public.next_po_number(uuid) to authenticated, service_role;
grant execute on function public.next_rtv_number(uuid) to authenticated, service_role;
grant execute on function public.next_debit_note_number() to authenticated, service_role;
grant execute on function public.next_transfer_number(uuid) to authenticated, service_role;

grant execute on function public.reorder_candidates(uuid) to authenticated, service_role;
grant execute on function public.returnable_po_lines(uuid) to authenticated, service_role;

grant execute on function public.create_purchase_order(uuid, uuid, text, jsonb) to authenticated, service_role;
grant execute on function public.issue_purchase_order(uuid) to authenticated, service_role;
grant execute on function public.receive_purchase_order(uuid, jsonb) to authenticated, service_role;
grant execute on function public.create_purchase_return(uuid, uuid, public.return_reason, text, text, jsonb) to authenticated, service_role;
grant execute on function public.create_stock_transfer(uuid, uuid, text, jsonb) to authenticated, service_role;

-- The internal draft generator has no permission check of its own, so it must
-- not be reachable from the browser; the checked wrapper below is the public API.
revoke all on function public.create_auto_reorder_drafts(uuid) from public, anon, authenticated;
grant execute on function public.create_auto_reorder_drafts(uuid) to service_role;

grant execute on function public.generate_auto_reorder_pos(uuid) to authenticated, service_role;
