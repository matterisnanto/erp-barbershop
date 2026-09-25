# Product Requirement Document (PRD) — Versi 4.0 Final
## BarberX ERP — Multi-Branch ERP Barbershop, POS Offline-First & Enterprise Management System

---

## 1. Visi & Ringkasan Produk
**BarberX ERP** adalah sistem manajemen terpadu (*Enterprise Resource Planning*) berbasis Cloud dan PWA Offline-First yang dirancang khusus untuk memenuhi kebutuhan bisnis barbershop skala kecil hingga rantai barbershop multi-cabang skala besar. 

Sistem ini menggabungkan operasional kasir cepat (*Point of Sale*), manajemen persediaan terpusat, pengadaan barang (*purchasing*) dengan pengembalian ke vendor (*Purchase Return / Return to Vendor*), pengawasan absensi berbasis lokasi (GPS Geofencing) dan foto selfie, portal mandiri barber (*Barber Self-Service*), skema komisi berjenjang (*tiered commission*), sistem membership langganan, manajemen mutu/SOP kebersihan, serta pembukuan akuntansi otomatis berbasis standar Odoo/Accurate.

Seluruh antarmuka pengguna dibangun menggunakan bahasa desain **Apple Glassmorphism** (translusensi *frosted glass*, efek *backdrop-blur*, sudut membulat modern, pencahayaan border responsif, dan skema warna dark/light) untuk memberikan pengalaman visual kelas atas (*luxurious & modern aesthetic*).

Sistem ini dirancang untuk alur kerja **Vibecoding** menggunakan **Freebuff** untuk inisialisasi awal dan **Cline** di VSCode untuk refactoring, pengujian error otomatis, dan pengiriman (*git push*) ke GitHub secara aman (0 Build Error Gate).

---

## 2. Target Pengguna & Role-Based Access Control (RBAC)

Sistem menggunakan hak akses bertingkat terpusat yang terikat pada `branch_id`:

1. **Super Admin / Owner**:
   - Akses tanpa batas ke seluruh cabang, laporan keuangan konsolidasi, pengawasan audit log, skema komisi global, dan konfigurasi sistem.
2. **Area Manager**:
   - Mengawasi sekelompok cabang di wilayah tertentu, menyetujui mutasi/transfer stok antar-cabang, meninjau laporan stok dan kinerja cabang area.
3. **Branch Manager**:
   - Mengelola operasional 1 cabang khusus, melakukan otorisasi PIN untuk *Void*, *Refund*, atau Diskon Khusus, menyetujui jadwal shift & cuti barber, serta melakukan pemeriksaan SOP kebersihan harian.
4. **Cashier (Kasir)**:
   - Mengoperasikan POS Kasir Offline-First, mencetak/mengirim e-receipt via WhatsApp, melakukan rekonsiliasi kas harian (*cash drawer handover*), dan mencatat penerimaan/pengeluaran kasir harian.
5. **Barber / Stylist**:
   - Mengakses **Barber Self-Service Portal** via HP: pemantauan komisi berjenjang real-time, absensi mandiri GPS/Selfie, pencatatan gaya rambut & foto hasil pangkas pelanggan, serta pengajuan cuti/tukar shift.

---

## 3. Cakupan Modul Utama (12 Modul ERP Lengkap)

### 3.1 Modul 1: Company Profile & Public Landing Page
- **Apple Glassmorphic Design**: Tampilan publik yang mewah dengan komponen *frosted glass*, hero section beranimasi, dan pengubah tema (Dark/Light Mode).
- **Katalog Layanan & Produk Retail**: Daftar jasa pangkas, perawatan khusus (*hair treatment/coloring*), dan produk retail (pomade, hair tonic) beserta harga, deskripsi, dan durasi.
- **Peta Cabang & Reservasi Online**: Integrasi Peta Lokasi Cabang (Google Maps API) dan widget reservasi publik untuk memilih cabang, memilih layanan, memilih barber favorit, dan memilih jam slot yang tersedia.

### 3.2 Modul 2: POS Kasir Offline-First (Progressive Web App)
- **Fast Cashier Grid**: Antarmuka kasir intuitif dengan filter kategori cepat, pencarian barang/layanan, dan pemilih barber bertugas per item.
- **PWA & Offline Resilience**: Beroperasi 100% offline menggunakan IndexedDB (Dexie.js) dan Service Worker. Transaksi disimpan secara lokal di browser saat internet mati dan otomatis disinkronkan ke Supabase Cloud begitu internet terhubung kembali tanpa duplikasi.
- **Multi-Payment & Split Payment**: Mendukung Tunai, QRIS Dinamis, EDC Bank, e-Wallet, serta pembayaran terpisah (*split payment*).
- **E-Receipt & Bluetooth Thermal Printing**: Cetak struk belanja via Bluetooth/USB Thermal Printer dan pengiriman *E-Receipt* otomatis ke WhatsApp pelanggan.

### 3.3 Modul 3: Keamanan Kasir & Kontrol Anti-Kecurangan (Fraud Prevention)
- **Otorisasi PIN Manager**: Setiap transaksi pembatalan (*Void*), pengembalian uang (*Refund*), atau pemberian diskon manual wajib memasukkan PIN 6-digit Branch Manager.
- **Rekonsiliasi Kas Harian (Cash Drawer Handover)**: Form pencatatan saldo kas awal shift, pencatatan kas fisik akhir shift, dan kalkulasi otomatis selisih tunai (*discrepancy*) saat *handover* shift / tutup toko.
- **System Audit Log**: Mencatat semua tindakan sensitif (perubahan harga, Void, hapus transaksi, penyesuaian stok manual) beserta ID pengguna, timestamp, dan alamat IP.

### 3.4 Modul 4: Supply Chain, Inventory & Purchasing (Termasuk Retur Pembelian / RTV)
- **Gudang Pusat & Stok Cabang**: Pemisahan inventaris untuk produk retail (dijual) dan produk konsumsi internal (shampoo, silet, sanitizer, pomade kerja).
- **Purchase Order (PO) Supplier & Auto-Reorder Point**: Pembelian barang ke vendor/supplier. Ketika stok menyentuh batas kritis (*min_stock_alert*), sistem otomatis menerbitkan draft PO.
- **Pengembalian Barang ke Vendor (Purchase Return / Return to Vendor - RTV)**: Fitur pengembalian barang cacat/rusak/salah ke supplier berdasarkan dokumen PO. Otomatis memotong stok, menerbitkan **Nota Debet (Debit Note)** untuk mengurangi utang usaha, dan mencatat jurnal retur secara otomatis.
- **Transfer Stok Antar-Cabang**: Pengiriman dan penerimaan barang antar-cabang dengan alur persetujuan (*Pending -> Approved -> Shipped -> Received*) dan mutasi stok otomatis.

### 3.5 Modul 5: HRM & Absensi Geofencing GPS + Foto Selfie
- **Validasi Absensi Ganda**: Staf melakukan *Clock-In* & *Clock-Out* wajib menyalakan GPS (validasi koordinat dan radius meter dari lokasi cabang) dan mengambil foto selfie via webcam/kamera HP.
- **Manajemen Shift & Penjadwalan**: Pengaturan jadwal jam kerja, hari libur, dan tukar shift staf per cabang.
- **Payroll & Komisi Otomatis**: Integrasi rekap absensi, ganjaran/potongan keterlambatan, dan akumulasi komisi ke dalam slip gaji bulanan.

### 3.6 Modul 6: Barber Self-Service Portal (Akses Smartphone Barber)
- **Personal Mobile Dashboard**: Barber dapat melihat jadwal kerja, antrean hari ini, dan **Tracker Komisi Progresif Real-Time** (menampilkan persentase komisi aktif, omset berjalan, dan target tier berikutnya).
- **Catatan & Portofolio Gaya Rambut**: Pencatatan preferensi potong rambut pelanggan langganan (misal: *"Fade 0.5, bagian atas 2cm, pomade matte"*) beserta foto hasil cukuran.
- **Absensi & Cuti Mandiri**: Akses tombol clock-in GPS/Selfie dan pengajuan cuti/tukar shift langsung dari smartphone barber.

### 3.7 Modul 7: Multi-Cabang & Multi-Tenant Management
- **Isolasi Data Cabang**: Seluruh transaksi, stok, dan absensi terikat pada `branch_id` untuk keamanan data.
- **Konsolidasi Perusahaan**: Owner/Super Admin dapat melihat ringkasan seluruh cabang dalam 1 dashboard terpusat.

### 3.8 Modul 8: Keuangan & Akuntansi (Odoo / Accurate Style)
- **Chart of Accounts (CoA)**: Struktur akun standar industri jasa & retail (Aset, Kewajiban, Ekuitas, Pendapatan, Beban Operasional).
- **Double-Entry Journaling Otomatis**: Pembuatan jurnal otomatis saat transaksi kasir selesai, pembelian PO, retur barang RTV, dan pembayaran gaji.
- **Laporan Keuangan**: Laporan Laba Rugi (*Profit & Loss*), Arus Kas (*Cash Flow*), Neraca (*Balance Sheet*), dan Pengeluaran Operasional (OpEx).

### 3.9 Modul 9: CRM, Membership Langganan, Promo & WhatsApp Automation
- **Database Pelanggan & Poin Loyalitas**: Profil pelanggan, riwayat kunjungan, dan poin reward.
- **Membership Langganan (VIP Subscription)**: Paket pangkas bulanan berulang dengan pemotongan kuota otomatis di POS Kasir.
- **Happy Hour Promo Engine**: Diskon otomatis di POS Kasir pada jam/hari sepi yang telah dijadwalkan.
- **Otomatisasi WhatsApp**: Notifikasi janji temu, pengiriman e-receipt, dan pesan pengingat pangkas otomatis setelah 3–4 minggu.

### 3.10 Modul 10: Barber Quality Control & Performance QA
- **Rating Kepuasan Pelanggan**: Form ulasan bintang 1–5 dari pelanggan setelah pangkas.
- **Escalation Alert**: Notifikasi otomatis ke Branch Manager jika pelanggan memberikan ulasan < 3 bintang.
- **SOP Kebersihan & Sanitasi**: Checklist inspeksi harian kondisi fisik cabang (sterilisasi clipper, kebersihan handuk, kerapian cermin) di HP Manager.

### 3.11 Modul 11: Manajemen Aset Barbershop
- **Tracking Aset Physical**: Inventarisasi kursi pangkas, clipper/mesin, AC, dekorasi per cabang.
- **Depresiasi Garis Lurus**: Perhitungan otomatis penyusutan nilai aset bulanan dan pengingat jadwal perawatan berkala.

### 3.12 Modul 12: Executive BI Analytics Dashboard
- **Key Performance Indicators (KPI)**: Total Revenue Konsolidasi, Gross Profit Margin, Average Order Value (AOV), dan Total Transaksi.
- **BI Visualizations**: Heatmap Jam Sibuk (*Peak Hours*), Grafik Tren Pendapatan, Leaderboard Barber Terfavorit, dan Analisis Perbandingan Performa Cabang.

---

## 4. Kebutuhan Non-Fungsional & Workflow Vibecoding

1. **Aturan Bebas Error (Zero-Error Gate)**:
   - Sebelum setiap *git push* ke GitHub, agen AI (Freebuff/Cline) **wajib** menjalankan pengujian otomatis:
     1. Typecheck: `npx tsc --noEmit`
     2. Linting: `npm run lint`
     3. Build Test: `npm run build`
   - Hanya ketika `npm run build` menghasilkan status **0 Error / Success**, kode boleh di-commit dan di-push ke GitHub.
2. **Kinerja Offline PWA**:
   - Waktu respons kasir < 100ms. Penyimpanan lokal di IndexedDB mampu menampung hingga 10.000 transaksi offline sebelum disinkronkan.
3. **Keamanan Data**:
   - Enskripsi SSL/TLS, otentikasi JWT Supabase, perlindungan PIN kasir, dan Supabase Row Level Security (RLS) pada tingkat database.
