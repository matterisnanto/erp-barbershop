# Master Prompt Guide — BarberX ERP (Versi 4.0 Final)
## Guide Instructing Freebuff & Cline for Step-by-Step Vibecoding

Gunakan prompt master ini secara berurutan. Salin (*copy-paste*) prompt per fase ke **Freebuff** (saat inisialisasi awal dari nol) atau **Cline** di VSCode (saat refactoring/penambahan fitur).

Setiap fase telah dilengkapi instruksi wajib pengujian error (`npx tsc --noEmit && npm run lint && npm run build`) dan komit/push otomatis ke GitHub.

---

### Phase 1: Freebuff Scaffold & Design System Apple Glassmorphism

```text
Buatkan project Next.js 14 (App Router, TypeScript Strict) dari nol untuk "BarberX ERP".
Gunakan Tailwind CSS, Shadcn UI, Lucide React, dan Framer Motion.

Konfigurasikan tema global dengan gaya "Apple Glassmorphism":
1. Di globals.css, definisikan utility classes:
   - .glass-card: bg-white/10 dark:bg-black/30 backdrop-blur-md border border-white/20 dark:border-white/10 shadow-xl rounded-2xl
   - .glass-input: bg-white/5 dark:bg-black/20 backdrop-blur-sm border border-white/20 focus:border-cyan-400/50 rounded-xl
   - .glass-button: bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm border border-white/30 rounded-xl transition-all duration-200 shadow-md
2. Sediakan toggle Dark/Light mode menggunakan next-themes.
3. Buat Main Layout Shell (app/(dashboard)/layout.tsx) dengan Sidebar Kiri frosted glass, navigasi icon halus, serta Header Atas yang menampilkan nama user dan dropdown pemilih cabang aktif.
4. Buat halaman publik Company Profile & Landing Page di app/company-profile/page.tsx dengan hero section glassmorphic, katalog layanan, peta cabang, dan modal booking online.

VERIFIKASI & GIT AUTO-PUSH:
Setelah selesai, jalankan terminal command:
npx tsc --noEmit && npm run lint && npm run build
Jika build sukses 0 error, jalankan:
git add . && git commit -m "feat: initial Next.js 14 Glassmorphism UI & Company Profile" && git push origin main
```

---

### Phase 2: Supabase PostgreSQL DDL, Auth PIN & Multi-Branch RBAC

```text
Hubungkan Next.js ke Supabase Backend untuk "BarberX ERP".

1. Jalankan migrasi / eksekusi DDL database lengkap berikut:
   - Tabel: branches, users, attendances, product_categories, products, branch_inventory, vendors, purchase_orders, purchase_order_items, purchase_returns, purchase_return_items, stock_transfers, stock_transfer_items, customers, barber_haircut_notes, commission_tiers, transactions, transaction_items, cash_reconciliations, audit_logs, chart_of_accounts, journal_entries, journal_items, customer_ratings, sop_inspections, assets.
   - Enums: user_role, transfer_status, transaction_status, payment_method, return_reason, return_status.
2. Terapkan Supabase Auth + Fitur Login PIN 6-digit untuk Kasir dan Barber.
3. Terapkan Middleware Next.js untuk proteksi route berdasarkan Role-Based Access Control (RBAC):
   - SUPER_ADMIN, AREA_MANAGER, BRANCH_MANAGER, CASHIER, BARBER.
4. Buat Supabase RLS Policy untuk mengisolasi data transaksi & stok berbasis branch_id user.

VERIFIKASI & GIT AUTO-PUSH:
Setelah selesai, jalankan terminal command:
npx tsc --noEmit && npm run lint && npm run build
Jika build sukses 0 error, jalankan:
git add . && git commit -m "feat: Supabase DDL, Auth PIN, and Multi-Branch RBAC middleware" && git push origin main
```

---

### Phase 3: POS Kasir Offline-First PWA (Dexie.js) & Fraud Control Security

```text
Kembangkan Modul POS Kasir Offline-First (PWA) dan Keamanan Kasir di app/(dashboard)/pos/page.tsx:

1. Fast Cashier UI (Apple Glassmorphic Style):
   - Grid produk & layanan pangkas dengan filter kategori cepat.
   - Sidebar Keranjang Belanja: kalkulasi otomatis total, pajak daerah PB1, diskon promo, dan komisi barber bertugas per item.
   - Opsi Pembayaran: Cash, QRIS Dinamis, EDC Bank, dan Split Payment.
   - Modal Pembayaran Sukses: Cetak struk via Bluetooth/USB Thermal Printer & Form Kirim E-Receipt via WhatsApp.
2. Engine Offline-First PWA:
   - Integrasikan Dexie.js (IndexedDB) untuk menyimpan katalog dan antrean transaksi lokal saat offline.
   - Tambahkan Service Worker background auto-sync untuk mengunggah transaksi offline ke Supabase saat koneksi terhubung kembali tanpa duplikasi.
3. Keamanan Kasir & Fraud Prevention:
   - Modal Otorisasi PIN 6-Digit Manager ketika kasir melakukan Void, Refund, atau Diskon Manual > 10%.
   - Modul Rekonsiliasi Kas Harian (Cash Drawer Handover): Input kas awal shift, hitung fisik kas akhir shift, dan kalkulasi otomatis selisih kasir.
   - Catat setiap tindakan sensitif ke tabel audit_logs.

VERIFIKASI & GIT AUTO-PUSH:
Jalankan `npx tsc --noEmit && npm run lint && npm run build`.
Jika 0 error, jalankan:
git add . && git commit -m "feat: Offline-First PWA POS Cashier & Fraud Security Controls" && git push origin main
```

---

### Phase 4: HRM Geofencing GPS/Selfie Attendance & Mobile Barber Portal

```text
Buatkan Modul HRM dan Barber Self-Service Portal:

1. Absensi Geofencing GPS + Foto Selfie (app/(dashboard)/hrm/attendances/page.tsx):
   - Gunakan HTML5 Geolocation API untuk memverifikasi posisi staf berada dalam radius meter lokasi cabang.
   - Integrasikan akses Webcam/Kamera HP untuk pengambilan Foto Selfie saat Clock-In & Clock-Out, lalu simpan foto ke Supabase Storage.
2. Barber Self-Service Portal (app/(dashboard)/barber-portal/page.tsx):
   - Tampilan Khusus Mobile HP (Glassmorphism Dark Mode).
   - Tracker Komisi Progresif Real-Time: Menampilkan pencapaian omset bulanan barber, persetujuan tier komisi aktif, dan indikator grafik target komisi berikutnya.
   - Form Catatan & Foto Gaya Rambut Pelanggan (Haircut Notes): Simpan resep potong rambut pelanggan langganan + foto hasil cukuran.
   - Absensi mandiri & form pengajuan cuti/tukar shift.

VERIFIKASI & GIT AUTO-PUSH:
Jalankan `npx tsc --noEmit && npm run lint && npm run build`.
Jika 0 error, jalankan:
git add . && git commit -m "feat: Geofencing GPS Selfie Attendance and Mobile Barber Portal" && git push origin main
```

---

### Phase 5: Purchasing, Return to Vendor (RTV), Auto-Reorder & Stock Transfer

```text
Kembangkan Modul Purchasing & Supply Chain di app/(dashboard)/supply-chain/:

1. Purchasing & PO Auto-Reorder:
   - Form Purchase Order (PO) ke Supplier.
   - Aturan Auto-Reorder Point: Jika stok branch_inventory menyentuh min_stock_alert, sistem otomatis menggenerasi Draft PO.
2. Retur Pembelian / Return to Vendor (RTV) (app/(dashboard)/supply-chain/purchase-returns/page.tsx):
   - Form Pengajuan Retur Barang Cacat/Salah berdasarkan PO.
   - Upload foto bukti fisik barang rusak.
   - Pemotongan stok otomatis & penerbitan Nota Debet (Debit Note).
   - Jurnal Otomatis Retur: Debit Utang Usaha, Kredit Persediaan Barang.
3. Transfer Stok Antar-Cabang:
   - Alur persetujuan transfer barang antar-cabang (Pending -> Approved -> Shipped -> Received) dengan mutasi stok otomatis.

VERIFIKASI & GIT AUTO-PUSH:
Jalankan `npx tsc --noEmit && npm run lint && npm run build`.
Jika 0 error, jalankan:
git add . && git commit -m "feat: Supply Chain Purchase Returns RTV and Auto-Reorder PO" && git push origin main
```

---

### Phase 6: Finance & Accounting (Odoo Style) & Asset Management

```text
Buatkan Modul Keuangan, Akuntansi, dan Manajemen Aset di app/(dashboard)/finance/ dan app/(dashboard)/assets/:

1. Akuntansi Odoo/Accurate Style:
   - Chart of Accounts (CoA) standar barbershop.
   - Automated Double-Entry Journaling dari Transaksi POS, PO Purchasing, Retur RTV, dan Payroll.
   - Laporan Keuangan Glassmorphic: Laba Rugi (P&L), Arus Kas (Cash Flow), Neraca, dan Beban OpEx.
2. Manajemen Aset Barbershop:
   - Tracking aset fisik per cabang (kursi pangkas, clipper, AC).
   - Perhitungan penyusutan depresiasi garis lurus bulanan otomatis dan kalender maintenance alat.

VERIFIKASI & GIT AUTO-PUSH:
Jalankan `npx tsc --noEmit && npm run lint && npm run build`.
Jika 0 error, jalankan:
git add . && git commit -m "feat: Odoo-style Finance Accounting and Asset Depreciation Management" && git push origin main
```

---

### Phase 7: CRM, VIP Subscriptions, Quality Control QA & SOP Inspections

```text
Kembangkan Modul CRM, Membership Langganan, dan Quality Control:

1. CRM & VIP Membership Subscriptions (app/(dashboard)/crm/page.tsx):
   - Database Pelanggan, Poin Loyalitas, dan Paket Membership Langganan Pangkas Bulanan.
   - Pemotongan otomatis kuota pangkas membership di POS Kasir.
   - Happy Hour Promo Engine: Diskon otomatis pada jam/hari sepi.
2. Quality Control & SOP Inspections (app/(dashboard)/quality-control/page.tsx):
   - Form Ulasan & Rating Bintang 1–5 Pelanggan pasca pangkas.
   - Escalation Alert otomatis ke Branch Manager jika rating < 3 bintang.
   - Form Checklist Audit SOP Kebersihan & Sanitasi Alat Harian untuk Branch Manager.

VERIFIKASI & GIT AUTO-PUSH:
Jalankan `npx tsc --noEmit && npm run lint && npm run build`.
Jika 0 error, jalankan:
git add . && git commit -m "feat: CRM Subscriptions, Happy Hour Promos, and Quality Control QA" && git push origin main
```

---

### Phase 8: Executive BI Analytics Dashboard & Final Full Build Verification

```text
Lengkapi Dashboard BI Eksekutif di app/(dashboard)/page.tsx dan lakukan pengujian akhir:

1. Executive BI Analytics:
   - KPI Metrics: Total Revenue Konsolidasi, Gross Margin %, Average Order Value, Total Transactions.
   - Recharts Visualizations: Heatmap Jam Sibuk (Peak Hours), Leaderboard Barber Terfavorit, Tren Pendapatan Harian/Mingguan, dan Perbandingan Omset Antar-Cabang.
2. Pengujian Akhir & Zero-Error Check:
   - Jalankan `npx tsc --noEmit`
   - Jalankan `npm run lint`
   - Jalankan `npm run build`
   - Pastikan seluruh rute Next.js (App Router) terkompilasi dengan status SUCCESS.
3. Lakukan git final commit & push:
   git add . && git commit -m "feat: complete BarberX ERP system release v4.0" && git push origin main
```
