-- ============================================================================
-- BarberX ERP · Phase 2 · Migration 8 of 9
-- Row Level Security.
--
-- Isolation model (per PRD module 7):
--   SUPER_ADMIN    → every branch, read + write
--   AREA_MANAGER   → every branch, read (approvals via can_manage_branch)
--   BRANCH_MANAGER → own branch only, read + write
--   CASHIER        → own branch only, POS writes
--   BARBER         → own branch own records only
--
-- Tables with no policy for a given command are denied by default, which is
-- why the append-only tables (audit_logs, journal_*) are write-locked here.
-- ============================================================================

-- ── Enable RLS everywhere ───────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'branches', 'users', 'attendances', 'product_categories', 'products',
    'branch_inventory', 'vendors', 'purchase_orders', 'purchase_order_items',
    'purchase_returns', 'purchase_return_items', 'stock_transfers',
    'stock_transfer_items', 'customers', 'barber_haircut_notes',
    'commission_tiers', 'transactions', 'transaction_items',
    'cash_reconciliations', 'audit_logs', 'chart_of_accounts',
    'journal_entries', 'journal_items', 'customer_ratings', 'sop_inspections',
    'assets'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ── 1. Branches ─────────────────────────────────────────────────────────────
drop policy if exists branches_public_read on public.branches;
create policy branches_public_read
  on public.branches for select
  to anon, authenticated
  using (true);

drop policy if exists branches_write_super_admin on public.branches;
create policy branches_write_super_admin
  on public.branches for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ── 2. Users ────────────────────────────────────────────────────────────────
drop policy if exists users_select_self_or_managed on public.users;
create policy users_select_self_or_managed
  on public.users for select
  to authenticated
  using (
    id = auth.uid()
    or public.is_super_admin()
    or public.is_area_manager()
    or (public.is_branch_manager() and branch_id = public.auth_branch_id())
  );

drop policy if exists users_update_self_or_managed on public.users;
create policy users_update_self_or_managed
  on public.users for update
  to authenticated
  using (
    id = auth.uid()
    or public.is_super_admin()
    or (public.is_branch_manager() and branch_id = public.auth_branch_id())
  )
  with check (
    id = auth.uid()
    or public.is_super_admin()
    or (public.is_branch_manager() and branch_id = public.auth_branch_id())
  );

-- Inserts normally happen through the auth.users trigger (SECURITY DEFINER).
drop policy if exists users_insert_super_admin on public.users;
create policy users_insert_super_admin
  on public.users for insert
  to authenticated
  with check (public.is_super_admin());

drop policy if exists users_delete_super_admin on public.users;
create policy users_delete_super_admin
  on public.users for delete
  to authenticated
  using (public.is_super_admin());

-- ── 3. Attendances ──────────────────────────────────────────────────────────
drop policy if exists attendances_select on public.attendances;
create policy attendances_select
  on public.attendances for select
  to authenticated
  using (user_id = auth.uid() or public.can_read_branch(branch_id));

drop policy if exists attendances_insert_own on public.attendances;
create policy attendances_insert_own
  on public.attendances for insert
  to authenticated
  with check (user_id = auth.uid() and public.can_operate_branch(branch_id));

drop policy if exists attendances_update on public.attendances;
create policy attendances_update
  on public.attendances for update
  to authenticated
  using (user_id = auth.uid() or public.can_manage_branch(branch_id))
  with check (user_id = auth.uid() or public.can_manage_branch(branch_id));

drop policy if exists attendances_delete_super_admin on public.attendances;
create policy attendances_delete_super_admin
  on public.attendances for delete
  to authenticated
  using (public.is_super_admin());

-- ── 4. Catalogue (public read: powers the company profile page) ─────────────
drop policy if exists product_categories_public_read on public.product_categories;
create policy product_categories_public_read
  on public.product_categories for select
  to anon, authenticated
  using (true);

drop policy if exists product_categories_write on public.product_categories;
create policy product_categories_write
  on public.product_categories for all
  to authenticated
  using (public.is_super_admin() or public.is_area_manager())
  with check (public.is_super_admin() or public.is_area_manager());

drop policy if exists products_public_read on public.products;
create policy products_public_read
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists products_write on public.products;
create policy products_write
  on public.products for all
  to authenticated
  using (public.is_super_admin() or public.is_area_manager())
  with check (public.is_super_admin() or public.is_area_manager());

-- ── 5. Branch inventory (the other half of the branch isolation rule) ───────
drop policy if exists branch_inventory_select on public.branch_inventory;
create policy branch_inventory_select
  on public.branch_inventory for select
  to authenticated
  using (public.can_read_branch(branch_id));

drop policy if exists branch_inventory_insert on public.branch_inventory;
create policy branch_inventory_insert
  on public.branch_inventory for insert
  to authenticated
  with check (public.can_operate_branch(branch_id));

drop policy if exists branch_inventory_update on public.branch_inventory;
create policy branch_inventory_update
  on public.branch_inventory for update
  to authenticated
  using (public.can_operate_branch(branch_id))
  with check (public.can_operate_branch(branch_id));

drop policy if exists branch_inventory_delete on public.branch_inventory;
create policy branch_inventory_delete
  on public.branch_inventory for delete
  to authenticated
  using (public.can_manage_branch(branch_id));

-- ── 6. Vendors ──────────────────────────────────────────────────────────────
drop policy if exists vendors_select_managers on public.vendors;
create policy vendors_select_managers
  on public.vendors for select
  to authenticated
  using (public.is_manager_tier());

drop policy if exists vendors_write on public.vendors;
create policy vendors_write
  on public.vendors for all
  to authenticated
  using (public.is_super_admin() or public.is_area_manager())
  with check (public.is_super_admin() or public.is_area_manager());

-- ── 7. Purchase orders ──────────────────────────────────────────────────────
drop policy if exists purchase_orders_select on public.purchase_orders;
create policy purchase_orders_select
  on public.purchase_orders for select
  to authenticated
  using (public.can_read_branch(branch_id));

drop policy if exists purchase_orders_insert on public.purchase_orders;
create policy purchase_orders_insert
  on public.purchase_orders for insert
  to authenticated
  with check (public.can_manage_branch(branch_id));

drop policy if exists purchase_orders_update on public.purchase_orders;
create policy purchase_orders_update
  on public.purchase_orders for update
  to authenticated
  using (public.can_manage_branch(branch_id))
  with check (public.can_manage_branch(branch_id));

drop policy if exists purchase_orders_delete_super_admin on public.purchase_orders;
create policy purchase_orders_delete_super_admin
  on public.purchase_orders for delete
  to authenticated
  using (public.is_super_admin());

drop policy if exists purchase_order_items_select on public.purchase_order_items;
create policy purchase_order_items_select
  on public.purchase_order_items for select
  to authenticated
  using (
    exists (
      select 1 from public.purchase_orders po
      where po.id = purchase_order_id and public.can_read_branch(po.branch_id)
    )
  );

drop policy if exists purchase_order_items_insert on public.purchase_order_items;
create policy purchase_order_items_insert
  on public.purchase_order_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.purchase_orders po
      where po.id = purchase_order_id and public.can_manage_branch(po.branch_id)
    )
  );

drop policy if exists purchase_order_items_update on public.purchase_order_items;
create policy purchase_order_items_update
  on public.purchase_order_items for update
  to authenticated
  using (
    exists (
      select 1 from public.purchase_orders po
      where po.id = purchase_order_id and public.can_manage_branch(po.branch_id)
    )
  )
  with check (
    exists (
      select 1 from public.purchase_orders po
      where po.id = purchase_order_id and public.can_manage_branch(po.branch_id)
    )
  );

drop policy if exists purchase_order_items_delete on public.purchase_order_items;
create policy purchase_order_items_delete
  on public.purchase_order_items for delete
  to authenticated
  using (
    exists (
      select 1 from public.purchase_orders po
      where po.id = purchase_order_id and public.can_manage_branch(po.branch_id)
    )
  );

-- ── 8. Purchase returns (RTV) ───────────────────────────────────────────────
drop policy if exists purchase_returns_select on public.purchase_returns;
create policy purchase_returns_select
  on public.purchase_returns for select
  to authenticated
  using (public.can_read_branch(branch_id));

drop policy if exists purchase_returns_insert on public.purchase_returns;
create policy purchase_returns_insert
  on public.purchase_returns for insert
  to authenticated
  with check (public.can_manage_branch(branch_id) and created_by = auth.uid());

drop policy if exists purchase_returns_update on public.purchase_returns;
create policy purchase_returns_update
  on public.purchase_returns for update
  to authenticated
  using (public.can_manage_branch(branch_id))
  with check (public.can_read_branch(branch_id));

drop policy if exists purchase_returns_delete_super_admin on public.purchase_returns;
create policy purchase_returns_delete_super_admin
  on public.purchase_returns for delete
  to authenticated
  using (public.is_super_admin());

drop policy if exists purchase_return_items_select on public.purchase_return_items;
create policy purchase_return_items_select
  on public.purchase_return_items for select
  to authenticated
  using (
    exists (
      select 1 from public.purchase_returns pr
      where pr.id = purchase_return_id and public.can_read_branch(pr.branch_id)
    )
  );

drop policy if exists purchase_return_items_write on public.purchase_return_items;
create policy purchase_return_items_write
  on public.purchase_return_items for all
  to authenticated
  using (
    exists (
      select 1 from public.purchase_returns pr
      where pr.id = purchase_return_id and public.can_manage_branch(pr.branch_id)
    )
  )
  with check (
    exists (
      select 1 from public.purchase_returns pr
      where pr.id = purchase_return_id and public.can_manage_branch(pr.branch_id)
    )
  );

-- ── 9. Stock transfers (both ends of the transfer must be visible) ──────────
drop policy if exists stock_transfers_select on public.stock_transfers;
create policy stock_transfers_select
  on public.stock_transfers for select
  to authenticated
  using (
    public.can_read_branch(source_branch_id)
    or public.can_read_branch(target_branch_id)
  );

drop policy if exists stock_transfers_insert on public.stock_transfers;
create policy stock_transfers_insert
  on public.stock_transfers for insert
  to authenticated
  with check (public.can_manage_branch(source_branch_id));

-- Receiving branch may also progress the status (SHIPPED → RECEIVED).
drop policy if exists stock_transfers_update on public.stock_transfers;
create policy stock_transfers_update
  on public.stock_transfers for update
  to authenticated
  using (
    public.can_manage_branch(source_branch_id)
    or public.can_operate_branch(target_branch_id)
  )
  with check (
    public.can_manage_branch(source_branch_id)
    or public.can_operate_branch(target_branch_id)
  );

drop policy if exists stock_transfers_delete_super_admin on public.stock_transfers;
create policy stock_transfers_delete_super_admin
  on public.stock_transfers for delete
  to authenticated
  using (public.is_super_admin());

drop policy if exists stock_transfer_items_select on public.stock_transfer_items;
create policy stock_transfer_items_select
  on public.stock_transfer_items for select
  to authenticated
  using (
    exists (
      select 1 from public.stock_transfers st
      where st.id = transfer_id
        and (public.can_read_branch(st.source_branch_id)
             or public.can_read_branch(st.target_branch_id))
    )
  );

drop policy if exists stock_transfer_items_write on public.stock_transfer_items;
create policy stock_transfer_items_write
  on public.stock_transfer_items for all
  to authenticated
  using (
    exists (
      select 1 from public.stock_transfers st
      where st.id = transfer_id and public.can_manage_branch(st.source_branch_id)
    )
  )
  with check (
    exists (
      select 1 from public.stock_transfers st
      where st.id = transfer_id and public.can_manage_branch(st.source_branch_id)
    )
  );

-- ── 10. Customers & haircut notes ───────────────────────────────────────────
drop policy if exists customers_select_staff on public.customers;
create policy customers_select_staff
  on public.customers for select
  to authenticated
  using (true);

drop policy if exists customers_insert_staff on public.customers;
create policy customers_insert_staff
  on public.customers for insert
  to authenticated
  with check (true);

drop policy if exists customers_update_staff on public.customers;
create policy customers_update_staff
  on public.customers for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists customers_delete_super_admin on public.customers;
create policy customers_delete_super_admin
  on public.customers for delete
  to authenticated
  using (public.is_super_admin());

drop policy if exists barber_haircut_notes_select on public.barber_haircut_notes;
create policy barber_haircut_notes_select
  on public.barber_haircut_notes for select
  to authenticated
  using (barber_id = auth.uid() or public.can_read_user_branch(barber_id));

drop policy if exists barber_haircut_notes_insert_own on public.barber_haircut_notes;
create policy barber_haircut_notes_insert_own
  on public.barber_haircut_notes for insert
  to authenticated
  with check (barber_id = auth.uid());

drop policy if exists barber_haircut_notes_update_own on public.barber_haircut_notes;
create policy barber_haircut_notes_update_own
  on public.barber_haircut_notes for update
  to authenticated
  using (barber_id = auth.uid() or public.can_read_user_branch(barber_id))
  with check (barber_id = auth.uid() or public.can_read_user_branch(barber_id));

drop policy if exists barber_haircut_notes_delete on public.barber_haircut_notes;
create policy barber_haircut_notes_delete
  on public.barber_haircut_notes for delete
  to authenticated
  using (barber_id = auth.uid() or public.is_super_admin());

-- ── 11. Commission tiers ────────────────────────────────────────────────────
drop policy if exists commission_tiers_select_staff on public.commission_tiers;
create policy commission_tiers_select_staff
  on public.commission_tiers for select
  to authenticated
  using (true);

drop policy if exists commission_tiers_write_super_admin on public.commission_tiers;
create policy commission_tiers_write_super_admin
  on public.commission_tiers for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ── 12. Transactions (branch isolation core) ────────────────────────────────
drop policy if exists transactions_select_branch on public.transactions;
create policy transactions_select_branch
  on public.transactions for select
  to authenticated
  using (public.can_read_branch(branch_id));

drop policy if exists transactions_insert_branch on public.transactions;
create policy transactions_insert_branch
  on public.transactions for insert
  to authenticated
  with check (public.can_operate_branch(branch_id));

-- Void / refund are manager-level actions (PIN authorisation in Phase 3).
drop policy if exists transactions_update_manager on public.transactions;
create policy transactions_update_manager
  on public.transactions for update
  to authenticated
  using (public.can_manage_branch(branch_id))
  with check (public.can_manage_branch(branch_id));

drop policy if exists transactions_delete_super_admin on public.transactions;
create policy transactions_delete_super_admin
  on public.transactions for delete
  to authenticated
  using (public.is_super_admin());

drop policy if exists transaction_items_select on public.transaction_items;
create policy transaction_items_select
  on public.transaction_items for select
  to authenticated
  using (public.can_read_transaction(transaction_id));

drop policy if exists transaction_items_insert on public.transaction_items;
create policy transaction_items_insert
  on public.transaction_items for insert
  to authenticated
  with check (public.can_operate_transaction(transaction_id));

drop policy if exists transaction_items_update on public.transaction_items;
create policy transaction_items_update
  on public.transaction_items for update
  to authenticated
  using (public.can_manage_transaction(transaction_id))
  with check (public.can_manage_transaction(transaction_id));

drop policy if exists transaction_items_delete on public.transaction_items;
create policy transaction_items_delete
  on public.transaction_items for delete
  to authenticated
  using (public.can_manage_transaction(transaction_id));

-- ── 13. Cash reconciliations ────────────────────────────────────────────────
drop policy if exists cash_reconciliations_select on public.cash_reconciliations;
create policy cash_reconciliations_select
  on public.cash_reconciliations for select
  to authenticated
  using (cashier_id = auth.uid() or public.can_read_branch(branch_id));

drop policy if exists cash_reconciliations_insert on public.cash_reconciliations;
create policy cash_reconciliations_insert
  on public.cash_reconciliations for insert
  to authenticated
  with check (cashier_id = auth.uid() and public.can_operate_branch(branch_id));

drop policy if exists cash_reconciliations_update_manager on public.cash_reconciliations;
create policy cash_reconciliations_update_manager
  on public.cash_reconciliations for update
  to authenticated
  using (public.can_manage_branch(branch_id))
  with check (public.can_manage_branch(branch_id));

drop policy if exists cash_reconciliations_delete_super_admin on public.cash_reconciliations;
create policy cash_reconciliations_delete_super_admin
  on public.cash_reconciliations for delete
  to authenticated
  using (public.is_super_admin());

-- ── 14. Audit log: staff write, managers read, nobody edits ─────────────────
drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select
  on public.audit_logs for select
  to authenticated
  using (user_id = auth.uid() or public.can_read_branch(branch_id));

drop policy if exists audit_logs_insert on public.audit_logs;
create policy audit_logs_insert
  on public.audit_logs for insert
  to authenticated
  with check (user_id = auth.uid() or user_id is null);

-- No UPDATE / DELETE policy on purpose: the append-only trigger enforces it.

-- ── 15. Finance ─────────────────────────────────────────────────────────────
drop policy if exists chart_of_accounts_select_managers on public.chart_of_accounts;
create policy chart_of_accounts_select_managers
  on public.chart_of_accounts for select
  to authenticated
  using (public.is_manager_tier());

drop policy if exists chart_of_accounts_write_super_admin on public.chart_of_accounts;
create policy chart_of_accounts_write_super_admin
  on public.chart_of_accounts for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists journal_entries_select_managers on public.journal_entries;
create policy journal_entries_select_managers
  on public.journal_entries for select
  to authenticated
  using (public.is_manager_tier() and public.can_read_branch(branch_id));

drop policy if exists journal_entries_write_super_admin on public.journal_entries;
create policy journal_entries_write_super_admin
  on public.journal_entries for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists journal_items_select_managers on public.journal_items;
create policy journal_items_select_managers
  on public.journal_items for select
  to authenticated
  using (
    exists (
      select 1 from public.journal_entries je
      where je.id = journal_entry_id
        and public.is_manager_tier()
        and public.can_read_branch(je.branch_id)
    )
  );

drop policy if exists journal_items_write_super_admin on public.journal_items;
create policy journal_items_write_super_admin
  on public.journal_items for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ── 16. Quality control ─────────────────────────────────────────────────────
drop policy if exists customer_ratings_select on public.customer_ratings;
create policy customer_ratings_select
  on public.customer_ratings for select
  to authenticated
  using (barber_id = auth.uid() or public.is_manager_tier());

drop policy if exists customer_ratings_insert_staff on public.customer_ratings;
create policy customer_ratings_insert_staff
  on public.customer_ratings for insert
  to authenticated
  with check (true);

drop policy if exists customer_ratings_update_managers on public.customer_ratings;
create policy customer_ratings_update_managers
  on public.customer_ratings for update
  to authenticated
  using (public.is_manager_tier())
  with check (public.is_manager_tier());

drop policy if exists customer_ratings_delete_super_admin on public.customer_ratings;
create policy customer_ratings_delete_super_admin
  on public.customer_ratings for delete
  to authenticated
  using (public.is_super_admin());

drop policy if exists sop_inspections_select on public.sop_inspections;
create policy sop_inspections_select
  on public.sop_inspections for select
  to authenticated
  using (public.can_read_branch(branch_id));

drop policy if exists sop_inspections_insert_managers on public.sop_inspections;
create policy sop_inspections_insert_managers
  on public.sop_inspections for insert
  to authenticated
  with check (public.is_manager_tier() and public.can_operate_branch(branch_id));

drop policy if exists sop_inspections_update_managers on public.sop_inspections;
create policy sop_inspections_update_managers
  on public.sop_inspections for update
  to authenticated
  using (public.can_manage_branch(branch_id))
  with check (public.can_manage_branch(branch_id));

drop policy if exists sop_inspections_delete_super_admin on public.sop_inspections;
create policy sop_inspections_delete_super_admin
  on public.sop_inspections for delete
  to authenticated
  using (public.is_super_admin());

-- ── 17. Assets ──────────────────────────────────────────────────────────────
drop policy if exists assets_select on public.assets;
create policy assets_select
  on public.assets for select
  to authenticated
  using (public.can_read_branch(branch_id));

drop policy if exists assets_insert on public.assets;
create policy assets_insert
  on public.assets for insert
  to authenticated
  with check (public.can_manage_branch(branch_id));

drop policy if exists assets_update on public.assets;
create policy assets_update
  on public.assets for update
  to authenticated
  using (public.can_manage_branch(branch_id))
  with check (public.can_manage_branch(branch_id));

drop policy if exists assets_delete_super_admin on public.assets;
create policy assets_delete_super_admin
  on public.assets for delete
  to authenticated
  using (public.is_super_admin());
