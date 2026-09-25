-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 6 of 9
-- Performance indexes for dashboards, POS lookups and RLS predicates.
-- ============================================================================

-- Auth / RBAC predicates
create index if not exists idx_users_branch on public.users (branch_id);
create index if not exists idx_users_role on public.users (role) where is_active;
create unique index if not exists ux_users_employee_code
  on public.users (employee_code) where employee_code is not null;
create index if not exists idx_users_phone on public.users (phone) where phone is not null;

-- Inventory & catalogue
create unique index if not exists ux_inventory_branch_product
  on public.branch_inventory (branch_id, product_id);
create index if not exists idx_inventory_low_stock
  on public.branch_inventory (branch_id) where stock_qty <= min_stock_alert;
create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_type on public.products (type) where is_active;

-- Sales
create index if not exists idx_transactions_branch_date
  on public.transactions (branch_id, created_at desc);
create index if not exists idx_transactions_cashier
  on public.transactions (cashier_id, created_at desc);
create index if not exists idx_transactions_status
  on public.transactions (status) where status <> 'COMPLETED';
create index if not exists idx_transaction_items_transaction
  on public.transaction_items (transaction_id);
create index if not exists idx_transaction_items_barber
  on public.transaction_items (barber_id) where barber_id is not null;

-- Supply chain
create index if not exists idx_po_branch_status on public.purchase_orders (branch_id, status);
create index if not exists idx_po_items_po on public.purchase_order_items (purchase_order_id);
create index if not exists idx_returns_branch_status on public.purchase_returns (branch_id, status);
create index if not exists idx_return_items_return on public.purchase_return_items (purchase_return_id);
create index if not exists idx_transfers_source_status on public.stock_transfers (source_branch_id, status);
create index if not exists idx_transfers_target_status on public.stock_transfers (target_branch_id, status);
create index if not exists idx_transfer_items_transfer on public.stock_transfer_items (transfer_id);

-- HRM
create index if not exists idx_attendances_user_date on public.attendances (user_id, clock_in desc);
create index if not exists idx_attendances_branch_date on public.attendances (branch_id, clock_in desc);

-- CRM & quality
create index if not exists idx_customers_phone on public.customers (phone);
create index if not exists idx_haircut_notes_customer on public.barber_haircut_notes (customer_id, created_at desc);
create index if not exists idx_ratings_barber on public.customer_ratings (barber_id, created_at desc);
create index if not exists idx_ratings_escalation
  on public.customer_ratings (escalation_status) where escalation_status <> 'NONE';
create index if not exists idx_sop_branch_date on public.sop_inspections (branch_id, created_at desc);

-- Finance & assets
create index if not exists idx_journal_branch_date on public.journal_entries (branch_id, entry_date desc);
create index if not exists idx_journal_items_entry on public.journal_items (journal_entry_id);
create index if not exists idx_journal_items_account on public.journal_items (account_id);
create index if not exists idx_assets_branch on public.assets (branch_id);
create index if not exists idx_assets_maintenance
  on public.assets (next_maintenance_date) where next_maintenance_date is not null;

-- Audit
create index if not exists idx_audit_user_date on public.audit_logs (user_id, created_at desc);
create index if not exists idx_audit_entity on public.audit_logs (entity_name, entity_id);
create index if not exists idx_audit_created on public.audit_logs (created_at desc);
