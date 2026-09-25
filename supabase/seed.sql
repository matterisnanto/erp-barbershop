-- ============================================================================
-- BarberX ERP · Phase 2 · seed.sql
-- Idempotent reference data (safe to re-run).
--
-- Deliberately DOES NOT create auth users: staff accounts must be created
-- through Supabase Auth so that auth.users and public.users stay in sync via
-- the `on_auth_user_created` trigger. See supabase/README.md → "Create staff
-- accounts & PINs" for the exact three-step recipe.
-- ============================================================================

-- ── Branches ────────────────────────────────────────────────────────────────
insert into public.branches
  (id, code, name, city, address, phone, latitude, longitude, radius_meters, open_time, close_time)
values
  ('b0000000-0000-4000-8000-000000000001', 'SDM', 'BarberX Flagship Sudirman', 'Jakarta Selatan',
   'Jl. Jend. Sudirman Kav. 52-53, SCBD, Jakarta Selatan', '+62 21 5150 8801',
   -6.22970000, 106.80830000, 75, '09:00', '21:00'),
  ('b0000000-0000-4000-8000-000000000002', 'KMG', 'BarberX Kemang Village', 'Jakarta Selatan',
   'Kemang Village Mall Lt. 2, Jl. Pangeran Antasari No. 36, Jakarta', '+62 21 5150 8802',
   -6.26070000, 106.81350000, 60, '10:00', '22:00'),
  ('b0000000-0000-4000-8000-000000000003', 'DGO', 'BarberX Dago Heritage', 'Bandung',
   'Jl. Ir. H. Juanda No. 128, Dago, Bandung', '+62 22 2504 7712',
   -6.88500000, 107.61300000, 50, '09:00', '20:00'),
  ('b0000000-0000-4000-8000-000000000004', 'SMY', 'BarberX Seminyak Sunset', 'Bali',
   'Jl. Kayu Aya No. 21, Seminyak, Badung, Bali', '+62 361 934 2201',
   -8.69050000, 115.15900000, 80, '10:00', '22:00')
on conflict do nothing;

-- ── Product categories ──────────────────────────────────────────────────────
insert into public.product_categories (id, name, description) values
  ('c0000000-0000-4000-8000-000000000001', 'Pangkas Rambut', 'Layanan potong rambut reguler hingga premium'),
  ('c0000000-0000-4000-8000-000000000002', 'Perawatan', 'Hair treatment, scalp detox, dan hair tonic'),
  ('c0000000-0000-4000-8000-000000000003', 'Pewarnaan', 'Hair coloring dan highlighting'),
  ('c0000000-0000-4000-8000-000000000004', 'Cukur & Jenggot', 'Shaving, beard trim, dan facial hair styling'),
  ('c0000000-0000-4000-8000-000000000005', 'Produk Retail', 'Pomade, hair tonic, shampoo retail'),
  ('c0000000-0000-4000-8000-000000000006', 'Consumable Internal', 'Bahan habis pakai internal outlet')
on conflict do nothing;

-- ── Products (services + retail + consumables) ──────────────────────────────
insert into public.products
  (id, category_id, name, sku, type, cost_price, retail_price, commission_rate, duration_minutes)
values
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001',
   'Pangkas Reguler', 'SVC-REG-030', 'SERVICE', 12000, 45000, 30.00, 30),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001',
   'Premium Cut & Wash', 'SVC-PRM-050', 'SERVICE', 22000, 85000, 35.00, 50),
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001',
   'Kids Haircut', 'SVC-KID-030', 'SERVICE', 15000, 50000, 30.00, 30),
  ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000004',
   'Royal Shaving & Beard Trim', 'SVC-SHV-025', 'SERVICE', 10000, 40000, 32.00, 25),
  ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000002',
   'Keratin Hair Treatment', 'SVC-KRT-075', 'SERVICE', 65000, 200000, 25.00, 75),
  ('d0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000002',
   'Scalp Detox & Massage', 'SVC-SCP-045', 'SERVICE', 35000, 120000, 28.00, 45),
  ('d0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000003',
   'Hair Coloring', 'SVC-COL-090', 'SERVICE', 55000, 150000, 25.00, 90),
  ('d0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000005',
   'Pomade Matte 80gr', 'RTL-POM-080', 'RETAIL', 38000, 75000, 10.00, 0),
  ('d0000000-0000-4000-8000-000000000009', 'c0000000-0000-4000-8000-000000000005',
   'Hair Tonic 100ml', 'RTL-TON-100', 'RETAIL', 32000, 60000, 10.00, 0),
  ('d0000000-0000-4000-8000-000000000010', 'c0000000-0000-4000-8000-000000000006',
   'Shampoo Refill 5L', 'CSM-SHP-500', 'CONSUMABLE', 145000, 0, 0.00, 0),
  ('d0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000006',
   'Disposable Blade Pack', 'CSM-BLD-100', 'CONSUMABLE', 25000, 0, 0.00, 0)
on conflict do nothing;

-- ── Vendors ─────────────────────────────────────────────────────────────────
insert into public.vendors (id, name, contact_name, phone, email, address) values
  ('a0000000-0000-4000-8000-000000000001', 'PT Grooming Supply Indonesia', 'Sari Melati',
   '+62 21 7788 1200', 'sales@groomingsupply.co.id', 'Jl. Industri Raya Blok C No. 12, Tangerang'),
  ('a0000000-0000-4000-8000-000000000002', 'CV Kreasi Barbershop Tools', 'Hendra Kusuma',
   '+62 22 4455 9080', 'order@kreasibarber.id', 'Jl. Soekarno Hatta No. 455, Bandung')
on conflict do nothing;

-- ── Preferred vendor per product (what the Auto-Reorder Point groups by) ────
-- Without this mapping every low-stock line is skipped as VENDOR_BELUM_DIPETAKAN
-- and no draft PO is ever produced. Disposable Blade Pack is intentionally left
-- unmapped so that skip path is reachable in a real database, not only in the
-- demo fixtures.
update public.products set preferred_vendor_id = 'a0000000-0000-4000-8000-000000000001'
 where sku in ('RTL-POM-080', 'RTL-TON-100');

update public.products set preferred_vendor_id = 'a0000000-0000-4000-8000-000000000002'
 where sku in ('CSM-SHP-500');

-- ── Tiered commission scheme ────────────────────────────────────────────────
insert into public.commission_tiers
  (id, name, role, min_revenue, max_revenue, commission_percentage, bonus_amount)
values
  ('f0000000-0000-4000-8000-000000000001', 'Tier 1 — Starter', 'BARBER', 0, 15000000, 10.00, 0),
  ('f0000000-0000-4000-8000-000000000002', 'Tier 2 — Growth', 'BARBER', 15000000, 30000000, 12.00, 250000),
  ('f0000000-0000-4000-8000-000000000003', 'Tier 3 — Elite', 'BARBER', 30000000, null, 15.00, 750000),
  ('f0000000-0000-4000-8000-000000000004', 'Cashier Standard', 'CASHIER', 0, null, 3.00, 0)
on conflict do nothing;

-- ── Chart of accounts (standard barbershop CoA) ─────────────────────────────
insert into public.chart_of_accounts (id, code, name, type) values
  ('e0000000-0000-4000-8000-000000000001', '1-1000', 'Kas & Setara Kas', 'ASSET'),
  ('e0000000-0000-4000-8000-000000000002', '1-1100', 'Kas di Bank', 'ASSET'),
  ('e0000000-0000-4000-8000-000000000003', '1-1200', 'Piutang Usaha', 'ASSET'),
  ('e0000000-0000-4000-8000-000000000004', '1-1300', 'Persediaan Barang Retail', 'ASSET'),
  ('e0000000-0000-4000-8000-000000000005', '1-1310', 'Persediaan Consumable', 'ASSET'),
  ('e0000000-0000-4000-8000-000000000006', '1-1400', 'Perlengkapan Outlet', 'ASSET'),
  ('e0000000-0000-4000-8000-000000000007', '1-2000', 'Peralatan & Kursi Pangkas', 'ASSET'),
  ('e0000000-0000-4000-8000-000000000008', '1-2900', 'Akumulasi Penyusutan', 'ASSET'),
  ('e0000000-0000-4000-8000-000000000009', '2-1000', 'Utang Usaha', 'LIABILITY'),
  ('e0000000-0000-4000-8000-000000000010', '2-1100', 'Utang Gaji & Komisi', 'LIABILITY'),
  ('e0000000-0000-4000-8000-000000000011', '2-1200', 'Utang Pajak PB1', 'LIABILITY'),
  ('e0000000-0000-4000-8000-000000000012', '3-1000', 'Modal Pemilik', 'EQUITY'),
  ('e0000000-0000-4000-8000-000000000013', '3-2000', 'Laba Ditahan', 'EQUITY'),
  ('e0000000-0000-4000-8000-000000000014', '4-1000', 'Pendapatan Jasa Pangkas', 'REVENUE'),
  ('e0000000-0000-4000-8000-000000000015', '4-1100', 'Pendapatan Perawatan & Coloring', 'REVENUE'),
  ('e0000000-0000-4000-8000-000000000016', '4-2000', 'Pendapatan Penjualan Retail', 'REVENUE'),
  ('e0000000-0000-4000-8000-000000000017', '4-3000', 'Pendapatan Membership', 'REVENUE'),
  ('e0000000-0000-4000-8000-000000000018', '5-1000', 'Harga Pokok Jasa', 'EXPENSE'),
  ('e0000000-0000-4000-8000-000000000019', '5-2000', 'Harga Pokok Penjualan Retail', 'EXPENSE'),
  ('e0000000-0000-4000-8000-000000000020', '6-1000', 'Beban Gaji & Komisi Barber', 'EXPENSE'),
  ('e0000000-0000-4000-8000-000000000021', '6-1100', 'Beban Sewa Outlet', 'EXPENSE'),
  ('e0000000-0000-4000-8000-000000000022', '6-1200', 'Beban Listrik, Air & Internet', 'EXPENSE'),
  ('e0000000-0000-4000-8000-000000000023', '6-1300', 'Beban Penyusutan Aset', 'EXPENSE'),
  ('e0000000-0000-4000-8000-000000000024', '6-1400', 'Beban Pemasaran & Promo', 'EXPENSE')
on conflict do nothing;

-- ── Assets (straight-line depreciation) ─────────────────────────────────────
insert into public.assets
  (id, branch_id, asset_code, name, category, purchase_date, purchase_cost,
   salvage_value, useful_life_months, next_maintenance_date, condition)
values
  ('aa000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
   'SDM-CHR-001', 'Kursi Pangkas Premium Takara', 'CHAIR', '2024-02-15', 18500000,
   1500000, 84, '2026-10-15', 'GOOD'),
  ('aa000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001',
   'SDM-CLP-001', 'Clipper Wahl Senior Cordless', 'CLIPPER', '2024-06-01', 3200000,
   200000, 48, '2026-10-01', 'GOOD'),
  ('aa000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001',
   'SDM-ACD-001', 'AC Daikin 2PK Inverter', 'AC', '2023-11-20', 9400000,
   500000, 96, '2026-11-20', 'NEEDS_SERVICE'),
  ('aa000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003',
   'DGO-CHR-001', 'Kursi Pangkas Classic Belmont', 'CHAIR', '2024-08-10', 14200000,
   1200000, 84, '2026-10-10', 'GOOD')
on conflict do nothing;

-- ── Opening stock for retail products (all branches) ────────────────────────
insert into public.branch_inventory (branch_id, product_id, stock_qty, min_stock_alert, max_stock_target)
select b.id, p.id,
       case when p.type = 'RETAIL' then 24 else 8 end,
       case when p.type = 'RETAIL' then 6 else 4 end,
       60
from public.branches b
cross join public.products p
where p.is_active
on conflict (branch_id, product_id) do nothing;

-- ============================================================================
-- Create staff accounts & PINs
-- ----------------------------------------------------------------------------
-- 1) Create the auth user (Dashboard → Authentication → Users → Add user, or
--    supabase.auth.admin.createUser in a server script) and put the profile
--    fields in user metadata:
--
--      {
--        "full_name": "Andi Wijaya",
--        "role": "BRANCH_MANAGER",
--        "branch_id": "b0000000-0000-4000-8000-000000000001",
--        "employee_code": "AW-001",
--        "phone": "081200000801"
--      }
--
--    The `on_auth_user_created` trigger mirrors it into public.users.
--
-- 2) Set the 6-digit PIN (run from a server context / SQL editor):
--
--      select public.set_user_pin(
--        (select id from auth.users where email = 'andi.wijaya@barberx.id'),
--        '246810'
--      );
--
-- 3) Sign in from /login → tab "PIN 6-Digit" using the email, phone or
--    employee_code plus the PIN.
-- ============================================================================
