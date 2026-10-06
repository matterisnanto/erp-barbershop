# Dokumen Teknis & Operasional — BarberX ERP

> **Dokumen wawancara teknis** — disusun dari pemindaian langsung source code (bukan dari asumsi). Jumlah tabel, nama fungsi, dan konstanta dicek ke file kode aktual. Commit referensi: `0fab329`.
> **Catatan struktur**: repo ini **tidak memiliki `src/`** — seluruh kode berada di root (`app/`, `lib/`, `components/`, `middleware.ts`, `supabase/`). Semua path di dokumen ini adalah path aktual.

---

## Daftar Isi

1. [Executive Summary & Arsitektur Sistem](#1-executive-summary--arsitektur-sistem)
2. [Struktur Routing & Middleware Security](#2-struktur-routing--middleware-security)
3. [Dokumentasi API & Server Actions (API Reference)](#3-dokumentasi-api--server-actions-api-reference)
4. [Dokumentasi Fungsi, Metode & Service Logic](#4-dokumentasi-fungsi-metode--service-logic)
5. [Database Schema & Relational Model](#5-database-schema--relational-model)
6. [Hak Akses & Otorisasi (RBAC & Supervisor PIN)](#6-hak-akses--otorisasi-rbac--supervisor-pin)
7. [Guideline Interview & Talking Points](#7-guideline-interview--talking-points)

---

## 1. Executive Summary & Arsitektur Sistem

### 1.1 Apa itu BarberX ERP?

BarberX ERP adalah **Sistem Informasi Manajemen multi-cabang untuk jaringan barbershop**, dibangun sebagai **Progressive Web App (PWA) offline-first** di atas Next.js 14 App Router + Supabase. Modul inti: POS kasir offline, HRM (absensi GPS + selfie, payroll, komisi barber), supply chain (PO, RTV, transfer stok antar-cabang), keuangan (CoA, jurnal double-entry otomatis), CRM, quality control, aset, dan BI dashboard.

Tiga pilar desain yang menjadi selling point teknis:

| Pilar | Implementasi nyata |
|---|---|
| **Offline-First** | Antrean transaksi POS disimpan di **Dexie.js (IndexedDB)**; Background Sync (`public/sw.js` + tag `barberx-sync`) mem-flush ke Supabase saat online; katalog di-cache dengan TTL 15 menit |
| **Multi-Branch + RLS** | Setiap tabel punya `branch_id`; **Row Level Security** Postgres + helper SQL (`can_read_branch()` dll.) mengisolasi data per cabang; middleware RBAC memfilter rute per role |
| **Stealth Security** | Prefix tersembunyi `/erp-barber/*`; pengunjung tanpa sesi yang mengetik path internal (`/admin`, `/pos`, `/finance`, …) menerima **404 palsu**, bukan redirect login; PIN supervisor 6-digit untuk aksi sensitif |

**Demo mode**: bila `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` kosong, `isSupabaseConfigured() === false` → seluruh layer jatuh ke fixture lokal (`lib/*-demo.ts`, `lib/mock-data.ts`) — build tetap lulus dan semua layar bisa dijelajahi tanpa backend.

### 1.2 Diagram Aliran Data (Offline → Cloud)

```text
┌─────────────────────────── CLIENT PWA (Browser) ───────────────────────────┐
│  React UI (App Router)  ──►  Zustand store (activeBranchId, offlineQueue)   │
│         │                                                                   │
│         ▼                                                                   │
│  Service Worker (public/sw.js)                                              │
│   • Cache app-shell (barberx-shell-v2) — navigasi network-first            │
│   • sync event 'barberx-sync' → pesan {type:"BARBERX_SYNC"} ke halaman      │
│         │                                                                   │
│         ▼                                                                   │
│  Dexie.js IndexedDB (BarberXLocalDB) — 7 tabel lokal                       │
│   • offlineTransactions (offlineGuid PK, synced 0|1)                       │
│   • attendanceEvents · leaveRequests · haircutNotes                        │
│   • products · categories · syncState                                       │
│   • Foto: JPEG 720px q0.75 (~60–120 kB) disimpan sebagai dataUrl saat offline│
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │  saat koneksi kembali
                                ▼
┌────────────────────── BACKGROUND SYNC ENGINE ──────────────────────────────┐
│  lib/pos/sync.ts  pushPendingTransactions()                                │
│   • loop antrean (max 25/flush), guard isPushing (re-entrancy)              │
│   • idempoten: offline_id = offlineGuid; error 23505 (unique) = SUKSES      │
│   • child rows: cek count transaction_items/payments sebelum insert         │
│  lib/hrm/sync.ts — event absensi/cuti/catatan pangkas                        │
│  Pemicu: useOfflineSync / useHrmSync / useSyncTrigger / SW Background Sync  │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │  Supabase JS (@supabase/ssr / browser client)
                                │  anon key + RLS  |  service-role di server only
                                ▼
┌─────────────────────────── SUPABASE CLOUD ─────────────────────────────────┐
│  PostgreSQL 15  •  28 tabel public.*  •  RLS di semua tabel               │
│  • Trigger: geofence, guard diskon, stok otomatis, jurnal RTV, audit       │
│  • RPC: next_invoice_number, verify_pin, receive_purchase_order, dll.      │
│  Storage (privat): attendance-selfies · barber-portfolio · rtv-evidence     │
└─────────────────────────────────────────────────────────────────────────────┘
```

Alur online (normal): UI → Server Action / PostgREST (anon+RLS) → Postgres. Supply chain (PO/RTV/Transfer) **sengaja online-only** — tidak lewat antrean Dexie, karena mutasi stok & jurnal harus atomik di server.

### 1.3 Tech Stack

| Layer | Teknologi | Bukti di kode | Kegunaan |
|---|---|---|---|
| Framework | **Next.js 14.2.35** App Router, TypeScript strict | `package.json`, `app/` | SSR/ISR, Server Actions, middleware edge |
| Database | **Supabase PostgreSQL** (tanpa ORM) | `supabase/migrations/*.sql` | Postgres + RLS + RPC + Storage; akses via supabase-js |
| Auth | **Supabase Auth** (@supabase/ssr) | `lib/supabase/client.ts`, `server.ts`, `middleware.ts` | Session cookie di-refresh di middleware; PKCE `/auth/callback` |
| Offline DB | **Dexie.js** (IndexedDB) | `lib/pos/dexie/db.ts` | Antrean POS/HRM offline, katalog lokal |
| Sync | Custom engine + **Web Background Sync** | `lib/pos/sync.ts`, `public/sw.js`, `lib/pwa/` | Flush idempoten saat online; SW hanya Chromium |
| State | **Zustand** | `lib/stores/app-store.ts` | `activeBranchId`, `offlineQueue`, sidebar, search |
| UI | Tailwind CSS + **Shadcn UI** custom glass | `components/ui/*`, `tailwind.config.ts` | Apple glassmorphism: blur, border putih translusen |
| Animasi | Framer Motion (opsional di komponen) | `components/**` | Transisi halaman/kartu |
| PIN/Auth server | `bcryptjs` via SQL `pgcrypto` | `supabase/migrations/..._000600_*.sql` | Hash PIN 6 digit (`set_user_pin`/`verify_pin`) |

### 1.4 Peta Direktori (aktual)

```text
erp-barbershop/
├── app/
│   ├── layout.tsx, page.tsx            # landing publik
│   ├── auth/callback/                  # SATU-SATUNYA route handler (GET, PKCE)
│   ├── erp-barber/(erp)/               # seluruh modul ERP (stealth prefix)
│   │   ├── dashboard · pos · supply-chain · attendance · payroll ·
│   │   │   employees · barber · finance · assets · crm · qc ·
│   │   │   settings · branches · users · executive
│   │   └── actions.ts (per modul HRM/POS/supply-chain)
│   ├── company-profile/, offline/, forbidden/
├── components/                         # ui/ layout/ pos/ hrm/ finance/ dll.
├── lib/
│   ├── supabase/ · auth/ · pos/ · hrm/ · finance/ · supply-chain/
│   ├── crm/ · quality-control/ · assets/ · pin-policy/ · pwa/ ·
│   │   media/ · stores/ · types/
├── middleware.ts                       # stealth 404 + session + RBAC
├── supabase/migrations/ (11 file) · seed.sql
└── public/sw.js · manifest.webmanifest
```

---

## 2. Struktur Routing & Middleware Security

### 2.1 Filosofi stealth

ERP tidak dipublikasikan di root: semua modul berada di bawah **`/erp-barber/*`**. Halaman publik hanya landing (`/`), company profile, dan `/erp-barber` (login gateway). Selain itu, **security by obscurity dilapis pertahanan lain**: RLS di database, guard trigger, dan PIN — stealth hanya lapisan pertama.

### 2.2 Aturan `middleware.ts` (Edge)

Urutan keputusan (kode aktual `middleware.ts`):

1. Jika Supabase belum dikonfigurasi → `NextResponse.next()` (demo mode, tanpa proteksi).
2. `getAuthContext(request)` (`lib/supabase/middleware.ts`): buat `createServerClient` @supabase/ssr, refresh cookie session, ambil user; role diambil dari `app_metadata.role` (hanya bisa ditulis service-role → tepercaya) dengan fallback satu kali read `public.users.role`.
3. **Stealth cloaking**: tanpa sesi + path di `STEALTH_404_PATHS` (`/admin`, `/dashboard`, `/login`, `/forbidden`, `/hrm`, `/pos`, `/supply-chain`, `/inventory`, `/barber-portal`, `/finance`, `/assets`, `/crm`, `/quality-control`, `/settings`, `/reports`) → balas `404 Not Found` (bukan redirect).
4. Sudah login di `/erp-barber` atau `/login` → redirect ke `ROLE_HOME` per role.
5. `/login` tanpa sesi → redirect `/erp-barber` (login gateway).
6. Path publik (`PUBLIC_ROUTES`) → lolos: `/`, `/company-profile`, `/erp-barber`, `/login`, `/forbidden`, `/offline`, `/auth`.
7. `/erp-barber/*` tanpa sesi → **404 stealth** (bukan redirect login). Dengan sesi tapi role tidak diizinkan `ROUTE_ACCESS` → redirect **`/forbidden?path=...`**.
8. Path non-publik non-ERP: tanpa sesi → 404; dengan sesi → lolos.

Matcher: semua route kecuali `_next/static`, `_next/image`, `favicon.ico`, dan aset gambar/teks statis — agar cookie hanya di-refresh di navigasi halaman.

### 2.3 Rute Publik vs Internal (tabel)

| Rute | Publik? | Modul | Hak akses role | Deskripsi |
|---|:-:|---|---|---|
| `/` | ✅ | Landing | Semua | Halaman profil publik |
| `/company-profile` | ✅ | Company | Semua | Company profile |
| `/erp-barber` | ✅ (gateway) | Auth | Semua | Login gateway (email + tab PIN) |
| `/auth/callback` | ✅ (handler) | Auth | Auth flow | Kode PKCE → session cookie |
| `/offline` | ✅ | PWA | Semua | Halaman fallback offline |
| `/forbidden` | ✅ (page) | Auth | Semua | Ditampilkan saat RBAC menolak |
| `/erp-barber/dashboard` | Internal | BI | SA, AM, BM, KASIR, BARBER | Executive dashboard |
| `/erp-barber/pos` | Internal | POS | SA, AM, BM, KASIR | Terminal kasir offline-first |
| `/erp-barber/purchasing` | Internal | Supply chain | SA, AM, BM | PO & penerimaan barang |
| `/erp-barber/inventory` | Internal | Inventaris | SA, AM, BM, KASIR | Stok, opname, katalog |
| `/erp-barber/attendance` | Internal | HRM | SA, AM, BM | Absensi GPS + selfie |
| `/erp-barber/payroll` | Internal | HRM | SA, AM, BM | Periode & payroll |
| `/erp-barber/employees` | Internal | HRM | SA, AM, BM | Master karyawan |
| `/erp-barber/barber` | Internal | Barber portal | SA, BM, BARBER | Self-service barber |
| `/erp-barber/finance` | Internal | Keuangan | SA, AM, BM | CoA, jurnal, P&L, cashflow |
| `/erp-barber/assets` | Internal | Aset | SA, AM, BM | Aset & depresiasi |
| `/erp-barber/crm` | Internal | CRM | SA, AM, BM, KASIR | Pelanggan, membership, promo |
| `/erp-barber/qc` | Internal | Quality control | SA, AM, BM | Rating & inspeksi SOP |
| `/erp-barber/settings` | Internal | Settings | SA, BM | Pengaturan cabang/PIN |
| `/erp-barber/branches` | Internal | Settings | SA, BM | Master cabang |
| `/erp-barber/users` | Internal | Users | SA | Manajemen pengguna |
| `/erp-barber/executive` | Internal | BI | SA, AM | Laporan lintas cabang |

Aturan matching: **longest-prefix** (`rolesForPath`); path tanpa rule = semua staf terautentikasi. Sidebar menyembunyikan menu yang ditolak `canAccessModule()`.

---

---

## 3. Dokumentasi API & Server Actions (API Reference)

### 3.1 Kejujuran arsitektur — baca ini dulu

Outline umum interview menanyakan "endpoint REST `/api/pos/checkout`". **Endpoint seperti itu tidak ada di repo ini.** Fakta:

- Ada **satu route handler**: `app/auth/callback/route.ts` → `GET`.
- Tidak ada `app/api/**` lain — tidak ada API gateway internal.
- Akses data lewat tiga jalur: (1) **Server Actions** (`"use server"`) di 3 file, (2) **PostgREST langsung** dari browser/anon key dengan RLS, (3) **RPC Postgres** dipanggil dari Server Actions maupun dari sync engine klien.
- Mutasi transaksi POS online-only (supply chain) dikerjakan Server Action + RPC atomik; transaksi POS offline menumpuk di Dexie lalu di-push `lib/pos/sync.ts` (bukan Server Action).

### 3.2 Route Handler

| Path | Method | Parameter | Return | Keamanan |
|---|---|---|---|---|
| `/auth/callback` | GET | `code` (string, kode PKCE), `next` (string, redirect target, default `/`) | `302 Redirect` ke `next` / `/login` / home role | Publik (wajib — alur OAuth); tanpa `code` atau Supabase belum dikonfigurasi → redirect `/login`; `exchangeCodeForSession` via @supabase/ssr |

### 3.3 Server Actions — `app/(dashboard)/pos/actions.ts`

Semua action memulai dengan pengecekan session (lewat `lib/supabase/server`) + resolusi role/cabang; tulis ke DB memakai **service-role hanya di server** (wajib `SUPABASE_SERVICE_ROLE_KEY`) dan mencatat `audit_logs`.

| Fungsi | Jenis | Tujuan | Keamanan / RBAC |
|---|---|---|---|
| `authorizeManagerPinAction(input)` | Mutasi (otorisasi) | Verifikasi PIN manager 6 digit via RPC `verify_pin(identifier, pin)` (bcrypt di `users.pin_code`; akun terkunci `pin_locked_until` bila gagal berkali-kali) untuk aksi void/refund/diskon > 10% | Role aktif harus manager tier (`MANAGER_ROLES`); hasil audit ditulis server-side |
| `applyTransactionActionAction(input)` | Mutasi | Aksi pada transaksi tersinkron: void (isi `void_reason`, `status=VOID`) atau refund (`status=REFUNDED`); diskon manual > `MANUAL_DISCOUNT_LIMIT` (10%) wajib bukti otorisasi PIN | `can_manage_transaction` + trigger SQL `guard_transaction_discount()` sebagai backstop server; append-only audit |
| `fetchExpectedCashAction(input)` | Read | Total kas CASH yang diharapkan sistem untuk cabang+tanggal via RPC `daily_cash_expected(branch_id, shift_date)` | Hanya cabang yang bisa diakses role (RLS) |
| `submitCashReconciliationAction(input)` | Mutasi | Simpan rekonsiliasi laci kas: `opening_amount`, `actual_physical_amount` → hitung `system_expected_amount`, `discrepancy_amount`, status | Staf cabang (INSERT); koreksi manajer; audit log wajib |

Contoh payload ilustrasi (bentuk mengikuti nama field RPC/kolom DB):

```json
{
  "action": "void",
  "transactionId": "<uuid transactions.id>",
  "reason": "Salah input item",
  "managerPinAuthorization": {
    "identifier": "EMP-003",
    "pin": "654321"
  }
}
```

### 3.4 Server Actions — `app/(dashboard)/supply-chain/actions.ts`

**Online-only** — tidak ada jalur Dexie untuk modul ini. Semua mutasi lewat RPC Postgres (atomik, memicu trigger stok/jurnal). Guard: role manager tier + cabang yang berwenang + cek transisi status di server.

| Fungsi | Jenis | RPC / tujuan |
|---|---|---|
| `fetchPurchasingOverviewAction(input)` | Read | Ringkasan PO, stok menipis, kandidat reorder |
| `generateAutoReorderAction(input)` | Mutasi | RPC `create_auto_reorder_drafts` / `generate_auto_reorder_pos` — draft PO per vendor untuk baris `stock_qty ≤ min_stock_alert` yang punya `preferred_vendor_id` dan belum punya PO terbuka |
| `createPurchaseOrderAction(input)` | Mutasi | RPC `create_purchase_order` — nomor `po_number` otomatis, status `DRAFT` |
| `issuePurchaseOrderAction(input)` | Mutasi | RPC `issue_purchase_order` — `DRAFT → ORDERED` |
| `receivePurchaseOrderAction(input)` | Mutasi | RPC `receive_purchase_order(p_receipts jsonb)` — `ORDERED → PARTIALLY_RECEIVED/RECEIVED`; stok `branch_inventory` bertambah via trigger `apply_sale_stock_movement` sebaliknya (penerimaan menambah stok) |
| `fetchReturnsWorkspaceAction` / `fetchReturnableLinesAction` | Read | Daftar RTV per status; baris yang masih bisa diretur per PO (`returnable_po_lines`) |
| `createPurchaseReturnAction(input)` | Mutasi | RPC `create_purchase_return` — dokumen RTV + item (reason enum: DEFECTIVE/WRONG_ITEM/EXPIRED/DAMAGED_IN_TRANSIT) |
| `transitionPurchaseReturnAction(input)` | Mutasi | RPC `create_purchase_return` path transisi + trigger `guard_purchase_return_transition`; status `APPROVED` memicu `apply_purchase_return_effects()` — potong stok, terbitkan nota debet (`debit_note_number`), post jurnal (DR 2-1000; CR 1-1300 retail / 1-1310 consumable) |
| `fetchTransfersWorkspaceAction` | Read | Daftar transfer stok antar-cabang beserta status |
| `createStockTransferAction(input)` | Mutasi | RPC `create_stock_transfer` — CHECK `source_branch_id ≠ target_branch_id`; payload item format `{ product_id, quantity, unit_cost }` (lihat `toOrderPayload()` di `lib/supply-chain/rules.ts`) |
| `transitionStockTransferAction(input)` | Mutasi | Transisi PENDING → APPROVED → SHIPPED → RECEIVED; trigger `apply_stock_transfer_effects` memindahkan stok source→target saat diterima; reject hanya bila status PENDING/APPROVED (`canRejectTransfer`) |
| `fetchReturnJournalAction(input)` | Read | Pratinjau jurnal yang akan terbit dari transaksi RTV (`JournalPreview`) |

Contoh payload ilustrasi `receivePurchaseOrderAction`:

```json
{
  "poId": "<uuid purchase_orders.id>",
  "receipts": [
    { "productId": "<uuid>", "receivedQty": 12 },
    { "productId": "<uuid>", "receivedQty": 8 }
  ]
}
```

### 3.5 Server Actions — `app/(dashboard)/hrm/actions.ts`

Mayoritas HRM bersifat **read-only di server** + audit trail (keputusan berat seperti payroll approval diproteksi RBAC + PIN policy di klien, sementara data master ditulis via RLS/insert terkontrol).

| Fungsi | Jenis | Tujuan |
|---|---|---|
| `logAttendanceAuditAction(input)` | Mutasi (audit) | Menulis jejak audit koreksi absensi (mis. override jam oleh manajer) ke `audit_logs` |
| `fetchTeamAttendanceAction(input)` | Read | Rekap absensi tim untuk manajer cabang (filter cabang/periode; RLS cabang berlaku) |
| `fetchCommissionTiersAction()` | Read | Tier komisi dari `public.commission_tiers` (fallback ke default Starter 10% / Growth 12% / Elite 15% + bonus di `lib/hrm/commission.ts`) |
| `fetchBarberMonthAction(input)` | Read | Ringkasan bulanan barber: pendapatan jasa, jumlah transaksi, progres menuju tier berikutnya (`computeCommissionProgress`) |

### 3.6 RPC Postgres yang dipanggil aplikasi (ringkas)

| RPC | Dipakai untuk |
|---|---|
| `verify_pin(identifier, pin)` / `set_user_pin(user_id, pin)` | Otorisasi PIN manager & setup awal |
| `next_invoice_number(branch_id)` | Nomor invoice harian per cabang `INV-<kode>-<tanggal>-<seq>` |
| `daily_cash_expected(branch_id, shift_date)` | Ekspektasi kas laci untuk rekonsiliasi |
| `next_po_number` / `next_rtv_number` / `next_debit_note_number` / `next_transfer_number` | Penomoran dokumen supply chain |
| `create_purchase_order` / `issue_purchase_order` / `receive_purchase_order(jsonb)` / `returnable_po_lines` | Lifecycle PO |
| `create_purchase_return` / `create_stock_transfer` | Dokumen RTV & transfer + guard transisi |
| `reorder_candidates` / `create_auto_reorder_drafts` / `generate_auto_reorder_pos` | Auto-reorder stok menipis |
| `haversine_meters(lat1,lon1,lat2,lon2)` | Perhitungan geofence otoritatif di DB |
| `asset_monthly_depreciation(asset_id)` / `asset_book_value(asset_id)` | Penyusutan & nilai buku aset |
| `log_audit(...)` | Penulisan audit_logs |

---

## 4. Dokumentasi Fungsi, Metode & Service Logic

### 4.1 Pricing Engine — `lib/pos/pricing.ts`

Konstanta: `PB1_TAX_RATE = 0.1` (pajak jasa barbershop), `MANUAL_DISCOUNT_LIMIT = 0.1`. Semua total dibulatkan `Math.round` (rupiah tanpa desimal praktis). `computeCartTotals()` adalah **single source of truth** — cart sidebar, dialog checkout, dan struk memanggil fungsi yang sama sehingga tidak mungkin berbeda angka.

Rumus (kode aktual):

```text
subtotal           = round( Σ (price × quantity) )
discountPercent    = min(100, max(0, promoPercent) + max(0, manualPercent))
discountAmount     = round( subtotal × discountPercent / 100 )
taxableBase        = max(0, subtotal − discountAmount)
taxAmount          = taxEnabled ? round(taxableBase × 0.1) : 0
total              = taxableBase + taxAmount
commission per baris = (type === "CONSUMABLE" || barberId kosong) ? 0
                       : round( (price × qty) × commissionRate / 100 )
```

Aturan kunci:

- **Diskon manual > 10%** (rasio `discountAmount/subtotal` **lebih besar dari** 0.1, bukan ≥) → `requiresManagerAuthorization()` = true → pintu `SupervisorPinModal` / `authorizeManagerPinAction`.
- PB1 dihitung **setelah diskon** (pada `taxableBase`), bukan dari subtotal kotor.
- Komisi barber **tidak pernah** diberikan untuk `CONSUMABLE` (gunting/sapu habis pakai).
- Split tender: `validateSplits()` mewajibkan jumlah pembayaran == total persis; `computeChange()` = `max(0, paid − total)`; `toPaymentMethod()` mengklasifikasikan CASH/QRIS/EDC/SPLIT.
- Rekonsiliasi laci kas: `expectedDrawer = openingAmount + expectedSalesCash`; `discrepancy = actual − expected`; status `BALANCED | SURPLUS | SHORTAGE`.

Contoh perhitungan:

```text
2 potong rambut @ Rp 75.000 + 1 pomade @ Rp 65.000 (CONSUMABLE)
promo 10%, diskon manual 5%, PPN aktif
subtotal    = 215.000
diskon      = 215.000 × 15% = 32.250
taxableBase = 182.750
PPN 10%     = 18.275
total       = 201.025
komisi      = (150.000 × rate/100) + 0   ← pomade tidak dikomisi
```

### 4.2 Promo & Happy Hour — `lib/pos/promo.ts` + CRM

Modul promo menyelesaikan `promoPercent` (dan label) dari kode promo / aturan Happy Hour (`lib/crm/*` memegang definisi paket membership & promo), lalu hasilnya dimasukkan ke `computeCartTotals()` sebagai `promoPercent`. Diskon promo **diakumulasi** dengan diskon manual (dibatasi maksimum 100%). QRIS dinamis (`lib/pos/qris.ts`) menyusun EMVCo payload dari env `NEXT_PUBLIC_QRIS_*`; bila merchant ID kosong, UI menampilkan QR pratinjau berlabel demo.

### 4.3 Dexie DB & Sync Engine — `lib/pos/dexie/*` + `lib/pos/sync.ts`

**Skema IndexedDB `BarberXLocalDB` v2** (7 tabel):

| Tabel | Primary key | Index | Isi |
|---|---|---|---|
| `products` | `id` | `sku`, `categoryId`, `type` | Katalog POS lokal |
| `categories` | `id` | `name` | Kategori katalog |
| `offlineTransactions` | `offlineGuid` | `synced` (0\|1), `branchId`, `createdAt`, `status` | Antrean penjualan offline |
| `syncState` | `key` | — | `catalog_seeded`, `catalog_synced_at`, `catalog_branch_id` |
| `attendanceEvents` | `offlineGuid` | `synced`, `userId`, `branchId`, `createdAt`, `kind` | Clock-in/out + foto selfie (dataUrl) |
| `leaveRequests` | `offlineGuid` | `status`, `userId`, `createdAt`, `synced` | Pengajuan cuti/tukar shift |
| `haircutNotes` | `offlineGuid` | `synced`, `barberId`, `createdAt`, `customerPhone` | Catatan + foto hasil pangkas |

**Algoritma sync idempoten** (poin wawancara paling sering ditanya):

1. Setiap transaksi lokal punya `offlineGuid` (UUID) yang dibawa ke cloud sebagai kolom **`transactions.offline_id varchar(100) UNIQUE`**.
2. `pushPendingTransactions()`: baca maks **25** antrean per flush; guard modul `isPushing` mencegah dua flush bersamaan; bila belum login Supabase, antrean dibiarkan utuh.
3. `pushTransaction()`: INSERT baris induk `transactions` dengan `offline_id = offlineGuid`. Bila server membalas error kode **`23505` (unique_violation)**, engine **tidak menganggap gagal** — artinya transaksi sudah pernah mendarat (retry setelah timeout) ATU nomor invoice bentrok; engine membaca kembali baris via `.eq("offline_id", offlineGuid)` untuk mengambil `serverId`, lalu memperbaiki nomor invoice bila perlu (fallback `resolveInvoiceNumber`).
4. **Child rows** (`transaction_items`, `transaction_payments`) hanya diinsert bila belum ada (dicek `count` dulu) — retry tidak menggandakan item.
5. Setelah sukses: `markTransactionSynced(offlineGuid, { serverId, invoiceNumber })` → `synced = 1`. Gagal → `markTransactionError(...)` → tetap di antrean, dicoba lagi.
6. Katalog: `syncCatalog(branchId)` mengambil 3 query paralel (categories, products aktif, stok cabang) lalu `replaceCatalog()`; dianggap basi bila `syncedAt` lebih tua dari **`CATALOG_TTL_MS` (15 menit)**, cabang berbeda, atau `forceCatalog`.
7. Pemicu flush: `useOfflineSync()`/`useSyncTrigger()` (online event, interval, fokus) dan **Background Sync** browser via SW (`tag: "barberx-sync"`) — Chromium saja; fallback manual tombol sinkron di UI.
8. Logout memanggil `clearShellCaches()` (cache SW) tapi **sengaja tidak** menghapus IndexedDB — transaksi offline selamat.

### 4.4 Geofencing & Selfie — `lib/hrm/geo.ts`, `lib/hrm/selfie.ts`, `lib/media/image.ts`

**Haversine** (dipakai identik di TS & SQL — radius bumi `6371000` m):

```text
Δlat = rad(lat₂ − lat₁) ; Δlon = rad(lon₂ − lon₁)
a    = sin²(Δlat/2) + cos(lat₁)·cos(lat₂)·sin²(Δlon/2)
jarak = round( 6371000 × 2 × asin(√a) ) meter
```

`checkGeofence(reading, target)` mengembalikan `distanceMeters`, `bearingDegrees` (untuk radar UI), dan verdict:

- `OUTSIDE` bila `jarak > radiusMeters` (default radius cabang 50 m, kolom `branches.radius_meters`);
- `UNCERTAIN` bila `accuracyMeters > radiusMeters` — koordinat mungkin di dalam tapi GPS terlalu kasar;
- `INSIDE` selain dua kondisi di atas.

**Penting untuk interview**: pembacaan browser hanyalah *proposal*. Otoritas ada di **Postgres**: trigger `guard_attendance_geofence()` menghitung ulang jarak dari koordinat cabang, menimpa `is_within_radius`, dan memaksa `status = OUT_OF_RANGE` bila di luar radius — spoofing GPS klien tidak lolos.

**Selfie & kompresi JPEG** (`lib/media/image.ts`, dipakai selfie absensi, foto hasil pangkas, bukti RTV):

- Pipeline: `getUserMedia` (kamera depan, ideal 1280×960) → frame ke canvas → **downscale sisi terpanjang ke 720 px** (`DEFAULT_CAPTURE.maxWidth`) → `canvas.toBlob("image/jpeg", 0.75)`.
- Hasil ~60–120 kB — jauh di bawah limit bucket Storage 5 MB, dan muat di IndexedDB saat offline.
- `dataUrlToBlob()` mengubah dataUrl tersimpan menjadi Blob untuk upload saat online; path objek selfie: `<auth.uid>/<file>.jpg` di bucket privat `attendance-selfies` (signed URL 3600 detik).

### 4.5 Supply Chain Rules — `lib/supply-chain/rules.ts`

Aturan status dibagi dua: **preview di TS** (untuk label tombol) dan **otoritas di SQL trigger** (untuk keputusan akhir) — fungsi TS sengaja pure dan dipakai bersama server & UI sehingga tombol tidak pernah menawarkan langkah yang akan ditolak database.

| Pipeline | Alur utama | Guard |
|---|---|---|
| **PO** | `DRAFT → ORDERED → RECEIVED` (+ `PARTIALLY_RECEIVED` bila kirim terbagi; `CANCELLED` terminal) | `canIssuePo` hanya dari DRAFT; `canReceivePo` dari ORDERED/PARTIALLY_RECEIVED; total = `round(Σ qty × unit_cost)` |
| **RTV** | `DRAFT → PENDING_APPROVAL → APPROVED → SHIPPED → COMPLETED` / `REJECTED` | Saat APPROVED: trigger potong stok + nota debet + jurnal; REJECTED tidak mengubah apa pun; `guard_purchase_return_transition()` menolak lompatan status |
| **Transfer** | `PENDING → APPROVED → SHIPPED → RECEIVED` / `REJECTED` | Reject hanya PENDING/APPROVED (`canRejectTransfer`) — barang dalam perjalanan tidak bisa dibatalkan di sistem; stok berpindah via `apply_stock_transfer_effects` saat RECEIVED; CHECK source ≠ target |

Auto-reorder: `groupReorderCandidates()` membagi kandidat stok menipis menjadi `groups` (siap jadi draft PO per vendor), `unmapped` (tanpa `preferred_vendor_id`), dan `blocked` (sudah ada PO terbuka — mencegah double order). `suggestedReorderQty = max(maxStockTarget − stockQty, 1)`. Severity: `stockQty ≤ 0` → `CRITICAL`, selain itu `LOW`.

### 4.6 Accounting & Depreciation — `lib/finance/*`, `lib/assets/*`

**Kode CoA acuan** (`lib/finance/auto-journal.ts` = seed `lib/finance/demo.ts`):

| Kode | Nama |
|---|---|
| `1-1000` | Kas & Bank |
| `1-2000` | Persediaan |
| `1-4100` | Akumulasi Penyusutan |
| `2-1000` | Utang Usaha |
| `2-2000` | Utang Pajak (PB1) |
| `4-1000` / `4-2000` | Pendapatan Jasa / Pendapatan Produk |
| `5-1000` | HPP Produk |
| `6-1000` / `6-4000` / `6-9000` | Beban Gaji / Beban Penyusutan / Beban Lain |

**Auto-journal** (`postAutoJournal()`) menghasilkan jurnal double-entry seimbang (`isBalanced = totalDebit === totalCredit`):

| Sumber | Debit | Kredit |
|---|---|---|
| Penjualan POS | 1-1000 (kas terkumpul) + 5-1000 (HPP produk) + 6-9000 (diskon) | 4-1000 (jasa) + 4-2000 (produk) + 2-2000 (PB1) |
| Penerimaan PO | 1-2000 (persediaan) | 2-1000 (utang vendor) |
| Retur pembelian | 2-1000 (kurangi utang) | 1-2000 (retur persediaan) |
| Payroll | 6-1000 (gaji+komisi+bonus) | 1-1000 (kas bank) |
| Penyusutan | 6-4000 (beban penyusutan) | 1-4100 (akumulasi penyusutan) |

Catatan: untuk RTV di database, kredit persediaan dipisah `1-1300` (retail) vs `1-1310` (consumable) oleh trigger `apply_purchase_return_effects()`.

**Depresiasi garis lurus** (TS `lib/assets/rules.ts` + fungsi SQL yang sama):

```text
penyusutan_bulanan = round( (purchase_cost − salvage_value) / useful_life_months )
nilai_buku         = max( purchase_cost − akumulasi_penyusutan , 0 )
usia_bulan         = (tahun_now − tahun_beli) × 12 + (bulan_now − bulan_beli)
```

Batasan data: `salvage_value ≤ purchase_cost` (CHECK di DB), `useful_life_months ≤ 0` → penyusutan 0. Setiap aset punya `condition` (EXCELLENT/GOOD/FAIR/POOR/DISPOSED di TS; varchar default `GOOD` di DB), jadwal `next_maintenance_date` + `maintenance_interval_days` (default 90 hari) dengan flag OVERDUE bila tanggal lewat.

---

## 5. Database Schema & Relational Model

### 5.1 Sumber & aturan main

- DDL hidup di **`supabase/migrations/`** — 11 file SQL berurutan. **Tanpa ORM**: tidak ada Prisma/Drizzle; aplikasi memanggil PostgREST + RPC.
- `supabase/seed.sql` idempoten (referensi produk, tier komisi, CoA, promo demo); seed **tidak** membuat auth user — akun staff dibuat via Supabase Auth lalu trigger `on_auth_user_created` menyalin metadata ke `public.users`.
- **28 tabel `public.*`** + 3 storage bucket privat. (Angka "33+" yang beredar di outline lama tidak ada di kode — sebutkan 28 saat interview.)

### 5.2 Enum PostgreSQL

| Enum | Nilai |
|---|---|
| `user_role` | `SUPER_ADMIN`, `AREA_MANAGER`, `BRANCH_MANAGER`, `CASHIER`, `BARBER` |
| `transfer_status` | `PENDING`, `APPROVED`, `SHIPPED`, `RECEIVED`, `REJECTED` |
| `transaction_status` | `COMPLETED`, `VOID`, `REFUNDED` |
| `payment_method` | `CASH`, `QRIS`, `EDC`, `SPLIT` |
| `return_reason` | `DEFECTIVE`, `WRONG_ITEM`, `EXPIRED`, `DAMAGED_IN_TRANSIT` |
| `return_status` | `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `SHIPPED`, `COMPLETED`, `REJECTED` |

### 5.3 Relasi antar-tabel (text ERD)

```text
auth.users ──(1:1)── public.users  (id = auth.users.id; role, pin_code bcrypt, branch_id)
public.branches ──┬──< users.branch_id
                  ├──< attendances (user_id, branch_id; offline_id UNIQUE)
                  ├──< branch_inventory (branch_id+product_id UNIQUE)
                  ├──< purchase_orders / purchase_returns / stock_transfers
                  ├──< transactions ──┬──< transaction_items (→products, barber_id→users)
                  │                   ├──< transaction_payments (split tender)
                  │                   └──< customer_ratings (1–5, escalation_status)
                  ├──< cash_reconciliations · sop_inspections · assets · journal_entries
                  └──< audit_logs (append-only via trigger)
product_categories ──< products (type SERVICE/RETAIL/CONSUMABLE) ──< branch_inventory,
                      purchase_order_items, purchase_return_items, stock_transfer_items
vendors ──< purchase_orders.vendor_id · purchase_returns.vendor_id · products.preferred_vendor_id
purchase_orders ──< purchase_order_items · purchase_returns ──< purchase_return_items
stock_transfers ──< stock_transfer_items   (CHECK source ≠ target)
customers ──< barber_haircut_notes (customer_id, barber_id→users)
users ──< commission_tiers (role) · leave_requests (user_id, branch_id; offline_id UNIQUE)
journal_entries ──< journal_items → chart_of_accounts
Storage: attendance-selfies · barber-portfolio · rtv-evidence  (semua privat)
```

### 5.4 Tabel inti — kolom & constraint kunci

| Tabel | PK | Kolom penting | FK / constraint |
|---|---|---|---|
| `branches` | `id uuid` | `code` UNIK, `latitude/longitude`, `radius_meters` (geofence, default 50), `open_time/close_time` | — |
| `users` | `id` | `role` enum, `pin_code` bcrypt, `pin_failed_attempts`, `pin_locked_until`, `employee_code` | `id`→`auth.users`; `branch_id`→`branches` |
| `attendances` | `id` | `offline_id` UNIK, `clock_in/out`, lat/lon, `accuracy_meters`, `distance_meters`, `is_within_radius`, `status` (trigger `OUT_OF_RANGE`) | `user_id`, `branch_id` |
| `products` | `id` | `sku` UNIK, `type` CHECK, `retail_price`, `commission_rate`, `duration_minutes`, `preferred_vendor_id` | `category_id`, `preferred_vendor_id` |
| `branch_inventory` | `id` | `stock_qty`, `min_stock_alert` (5), `max_stock_target` (50) | UNIQUE (`branch_id`,`product_id`) |
| `purchase_orders` | `id` | `po_number` UNIK, `status` (DRAFT/ORDERED/PARTIALLY_RECEIVED/RECEIVED/CANCELLED), `is_auto_generated` | `branch_id`, `vendor_id`, `created_by` |
| `purchase_returns` | `id` | `return_number` UNIK, `status` enum, `reason` enum, `proof_photo_url`, `debit_note_number` | `purchase_order_id`, `branch_id`, `vendor_id` |
| `stock_transfers` | `id` | `transfer_number` UNIK, `status` enum, `shipped_at`, `received_at` | source/target (CHECK ≠) |
| `transactions` | `id` | **`offline_id` UNIK** (kunci idempoten), `invoice_number` UNIK, `subtotal/tax/total/discount/final_amount`, `promo_code`, `payment_method`, `status`, `void_reason` | `branch_id`, `cashier_id`, `customer_id` |
| `transaction_items` | `id` | `price`, `quantity` (>0), `commission_amount` | `transaction_id`, `product_id`, `barber_id` |
| `transaction_payments` | `id` | `method` enum, `amount` (>0), `reference_no` | `transaction_id` |
| `chart_of_accounts` | `id` | `code` UNIK (format `x-yyyy`), `type` CHECK | — |
| `journal_entries` | `id` | `entry_date`, `source` (MANUAL/POS/PURCHASE/PURCHASE_RETURN/PAYROLL/DEPRECIATION), `total_debit/credit` | `branch_id` |
| `journal_items` | `id` | `debit`/`credit` — CHECK tidak boleh keduanya > 0 | `journal_entry_id`, `account_id` |
| `assets` | `id` | `asset_code` UNIK, `purchase_cost`, `salvage_value` (≤ cost), `useful_life_months`, `accumulated_depreciation`, `condition` varchar default `GOOD` | `branch_id` |
| `leave_requests` | `id` | `offline_id` UNIK, tipe cuti/tukar shift, `status` | `user_id`, `branch_id` |
| `audit_logs` | `id` | `action`, `entity_name/entity_id`, `details jsonb`; **append-only** (UPDATE/DELETE ditolak trigger) | `user_id`, `branch_id` |

Tabel lain: `product_categories`, `vendors`, `purchase_order_items`, `purchase_return_items`, `stock_transfer_items`, `customers`, `barber_haircut_notes`, `commission_tiers`, `cash_reconciliations`, `customer_ratings`, `sop_inspections`.

### 5.5 Trigger & RPC penting (pertahanan di DB)

| Mekanisme | Efek |
|---|---|
| `guard_attendance_geofence()` | Hitung ulang jarak Haversine di DB; set `is_within_radius`; paksa `OUT_OF_RANGE`; verifikasi clock-out bila koordinat dikirim |
| `guard_transaction_discount()` | Tolak diskon manual > 10% tanpa `promo_code` dan tanpa approver manager — backstop server atas keputusan klien |
| `apply_sale_stock_movement()` | Penjualan POS mengurangi `branch_inventory` |
| `apply_purchase_return_effects()` | RTV APPROVED: potong stok + nota debet + jurnal (CR 1-1300/1-1310) |
| `apply_stock_transfer_effects()` / `guard_stock_transfer_transition()` | Mutasi stok saat RECEIVED; validasi urutan status |
| `trigger_auto_reorder_on_low_stock()` | Stok ≤ alert → picu auto-reorder |
| `prevent_audit_mutation()` | Audit log hanya INSERT |
| `handle_new_user()` | Salin metadata Auth → `public.users` |
| `set_purchase_return_item_total` | Sync total item RTV |
| RLS (~80 policy) | Setiap tabel: SELECT/INSERT/UPDATE/DELETE diikat role + cabang (`can_read/operate/manage_branch`, `can_read/operate/manage_transaction`, `is_manager_tier`, `is_super_admin`) |

### 5.6 Skema Dexie (IndexedDB)

Lihat bagian **4.3** — 7 tabel: `products`, `categories`, `offlineTransactions`, `syncState`, `attendanceEvents`, `leaveRequests`, `haircutNotes`.

### 5.7 TypeScript Types (`lib/**/types.ts`)

| Domain | File | Tipe kunci |
|---|---|---|
| Workspace | `lib/types/workspace.ts` | `WorkspaceUser`, `WorkspaceBranch` (latitude/longitude/radiusMeters), `DataSource` |
| POS | `lib/pos/types.ts` | `PosProduct`, `CartLine`, `CartTotals`, `PaymentSplit`, `PromoRule`, `LocalTransaction` (offlineGuid, synced 0\|1), `ManagerAuthorization`, `SyncOutcome` |
| HRM | `lib/hrm/types.ts` | `LocalAttendanceEvent`, `LocalLeaveRequest`, `LocalHaircutNote`, `CommissionTier`, `BarberMonthlySummary` |
| Finance | `lib/finance/types.ts` | `CoAItem`, `JournalEntry/JournalLine`, `ProfitLossReport`, `BalanceSheetReport`, `CashFlowReport` |
| Supply chain | `lib/supply-chain/types.ts` | `PurchaseOrder/Return/Transfer(+Line)`, `ReorderCandidate`, `JournalPreview` |
| CRM / QC / Aset | `lib/crm|quality-control|assets/types.ts` | `Customer`, `MembershipPackage`, `ServiceReview`, `SOPInspection`, `Asset`, `DepreciationSchedule` |
| PIN | `lib/pin-policy/types.ts` | `PinRoleLevel`, `SensitiveActionGroup`, `PinPolicyConfig`, `PinAuditLogEntry` |

---

## 6. Hak Akses & Otorisasi (RBAC & Supervisor PIN)

### 6.1 Lima Role (hierarki angka: SA=5, AM=4, BM=3, KASIR=2, BARBER=1)

| Role | Home (`ROLE_HOME`) | Ringkas wewenang |
|---|---|---|
| `SUPER_ADMIN` / Owner | `/erp-barber/dashboard` | Segala modul; satu-satunya yang buka `/users`; bypass semua PIN |
| `AREA_MANAGER` | `/erp-barber/dashboard` | Multi-cabang (area); laporan executive; bypass semua PIN |
| `BRANCH_MANAGER` | `/erp-barber/dashboard` | Operasional satu cabang: approval PO/RTV/transfer, payroll, absensi; otorisasi PIN supervisor |
| `CASHIER` / Kasir | `/erp-barber/pos` | POS, CRM dasar, lihat inventaris; tanpa approval |
| `BARBER` / Stylist | `/erp-barber/barber` | Portal self-service + catatan pelanggan; tanpa modul operasional lain |

### 6.2 Matriks rute (`ROUTE_ACCESS` — dijaga middleware)

| Prefix | SA | AM | BM | KASIR | BARBER |
|---|:-:|:-:|:-:|:-:|:-:|
| `/erp-barber/pos` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `/erp-barber/purchasing` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/inventory` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `/erp-barber/attendance` · `/payroll` · `/employees` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/barber` | ✅ | ❌ | ✅ | ❌ | ✅ |
| `/erp-barber/finance` · `/assets` · `/qc` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/crm` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `/erp-barber/settings` · `/branches` | ✅ | ❌ | ✅ | ❌ | ❌ |
| `/erp-barber/users` | ✅ | ❌ | ❌ | ❌ | ❌ |
| `/erp-barber/executive` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `/erp-barber/dashboard` & path lain | ✅ | ✅ | ✅ | ✅ | ✅ |

Matching **longest-prefix**; tanpa rule = semua staf terautentikasi; gagal → `/forbidden?path=...`.

### 6.3 Action Permission Matrix — **21 action gates** (`ACTION_CATEGORIES` di `lib/auth/rbac.ts`)

> Catatan jujur: klaim "28 CUD gates" tidak cocok dengan kode. Aktual: **4 kategori / 21 action ID** (POS 4, Stok 7, HRM 7, Keuangan-Settings 3) + terpisah **14 sensitive action** di PIN policy. Saat interview sebut angka 21 + 14 beserta file-nya.

| Action ID | Label | SA | AM | BM | KASIR | BARBER |
|---|---|:-:|:-:|:-:|:-:|:-:|
| `pos_void` | Void transaksi | ✅ | ✅ | ✅ | ❌ | ❌ |
| `pos_refund` | Refund penjualan | ✅ | ✅ | ✅ | ❌ | ❌ |
| `pos_discount_override` | Diskon manual > 10% | ✅ | ✅ | ✅ | ❌ | ❌ |
| `pos_cash_drawer` | Laci kas & rekonsiliasi | ✅ | ✅ | ✅ | ✅ | ❌ |
| `stock_opname_adjust` | Stock opname | ✅ | ✅ | ✅ | ❌ | ❌ |
| `stock_transfer_approve` | Approve transfer | ✅ | ✅ | ✅ | ❌ | ❌ |
| `stock_return_vendor` | RTV | ✅ | ✅ | ✅ | ❌ | ❌ |
| `inventory_view` | Lihat inventaris | ✅ | ✅ | ✅ | ✅ | ❌ |
| `inventory_add/edit/delete` | CUD barang (PIN supervisor) | ✅ | ✅ | ✅ | ❌ | ❌ |
| `hrm_attendance_override` | Koreksi absensi GPS | ✅ | ✅ | ✅ | ❌ | ❌ |
| `hrm_payroll_approve` | Approve payroll | ✅ | ✅ | ✅ | ❌ | ❌ |
| `hrm_leave_approve` | Approve cuti | ✅ | ✅ | ✅ | ❌ | ❌ |
| `hrm_view` | Lihat data karyawan | ✅ | ✅ | ✅ | ✅ | ❌ |
| `hrm_add/edit/delete` | CUD karyawan (PIN supervisor) | ✅ | ✅ | ✅ | ❌ | ❌ |
| `finance_journal_manual` | Jurnal manual | ✅ | ✅ | ✅ | ❌ | ❌ |
| `finance_export_report` | Export laporan | ✅ | ✅ | ✅ | ❌ | ❌ |
| `settings_user_branch_mgmt` | CUD user & cabang | ✅ | ✅ | ✅ | ❌ | ❌ |

`SUPER_ADMIN` dan `AREA_MANAGER` menerima `ALL_ACTION_IDS` (bypass PIN); `BARBER` = daftar kosong. `PROTECTED_ROLES = {SUPER_ADMIN, BRANCH_MANAGER}` — role ini tidak boleh dihapus/diturunkan.

### 6.4 Supervisor PIN — dua lapis kebijakan

**Lapis 1 — PIN Policy** (`lib/pin-policy/`): 14 sensitive action dalam 6 grup (`SENSITIVE_ACTION_GROUPS`):

| Grup | Action ID (14 total) |
|---|---|
| Kasir & Transaksi POS | `pos_void`, `pos_refund`, `pos_discount_override` |
| Master Data & Katalog | `catalog_price_edit`, `catalog_category_manage` |
| Stok & Inventaris | `stock_opname_adjust`, `stock_transfer_approve` |
| Penggajian & Karyawan | `hrm_employee_manage`, `hrm_salary_edit`, `hrm_payroll_approve` |
| Keuangan & Aset | `finance_journal_manual`, `asset_delete` |
| Akses Sistem | `settings_user_manage`, `settings_role_matrix` |

Default: semua enabled dengan `minRole: "BRANCH_MANAGER"`; config di `localStorage["barberx_pin_policy"]`; audit log `localStorage["barberx_pin_audit_log"]` (maks 500 entri). `roleMeetsMinimum()` membandingkan level hierarki (5/4/3).

**Alur `SupervisorPinModal`** (`components/ui/supervisor-pin-modal.tsx`) — cara kerja pemicu:

1. Komponen tujuan memanggil `usePinGate().requestPinGate(actionId, actionLabel, callback)` atau me-render `PinGateModal` (`lib/pin-policy/pin-gate.tsx`).
2. `usePinPolicy().isPinRequired(actionId)` → bila false, callback langsung jalan (tanpa modal).
3. Bila true, modal terbuka: input **PIN 6 digit** (keypad numerik glassmorphism, auto-validasi saat 6 digit terisi).
4. Validasi: PIN harus cocok dengan peta supervisor dan role PIN harus ≥ `minRole` (mis. PIN kasir/barber ditolak meski PIN benar — harus PIN manager ke atas).
5. Sukses → `recordAudit()` (pelaku, role, role otorisator, ringkasan perubahan) + callback eksekusi aksi.
6. Gagal → toast error, input dibersihkan; aksi dibatalkan.

> **Batasan demo yang harus jujur disebut**: di kode demo, `DEMO_PINS` hard-coded (`123456`→SUPER_ADMIN, `654321`/`112233`→BRANCH_MANAGER, `334455`→AREA_MANAGER). Jalur produksi yang benar adalah `authorizeManagerPinAction` → RPC `verify_pin()` yang memverifikasi **bcrypt `users.pin_code`** di server + lockout `pin_locked_until`; keputusan void/refund/diskon > 10% juga dijaga **trigger SQL** `guard_transaction_discount()`. Jadi PIN klien = UX gate; keamanan sesungguhnya = server + DB.

### 6.5 Pertahanan berlapis (jawaban ringkas)

```text
1. Edge middleware  → stealth 404 + refresh session + RBAC rute
2. Server Actions   → session check + service-role server-only + audit_logs
3. Row Level Security → isolasi cabang di setiap tabel
4. Trigger SQL      → geofence dihitung ulang, guard diskon, stok & jurnal atomik,
                       audit append-only, transisi dokumen tervalidasi
5. PIN supervisor   → bcrypt + lockout di server; policy + audit di klien
```

---

## 7. Guideline Interview & Talking Points

Bagian ini berisi jawaban siap pakai untuk pertanyaan interview yang paling sering muncul terkait BarberX ERP. Semua klaim dapat diverifikasi ke path kode yang disebutkan.

### 7.1 "Bagaimana sistem menangani transaksi saat internet mati?"

**Jawaban ringkas (30 detik):**
"POS BarberX offline-first. Saat checkout, transaksi langsung ditulis ke IndexedDB lewat Dexie.js dengan UUID lokal (`offlineGuid`) dan status `synced = 0`. Kasir tetap bisa melayani pelanggan — struk tetap tercetak dari cache. Saat koneksi kembali, Background Sync Service Worker atau event online memicu flush; transaksi di-push ke Supabase dengan `offline_id` yang sama."

**Detail teknis bila ditanya lanjut:**

- Tabel lokal: `offlineTransactions` di `BarberXLocalDB` (`lib/pos/dexie/db.ts`) — bukan localStorage, karena IndexedDB lebih besar dan mendukung index.
- Pemicu flush bertingkat: (1) event `online`, (2) interval & fokus aplikasi via `useOfflineSync`/`useSyncTrigger`, (3) **Background Sync** browser (`public/sw.js`, tag `barberx-sync`) — Chromium; fallback tombol manual sinkron + indikator antrean (`SyncStatusBar`).
- Foto selfie absensi & catatan barber juga bisa offline (dataUrl JPEG di `attendanceEvents`/`haircutNotes`), baru di-upload saat online.
- Batas jujur: supply chain (PO/RTV/transfer) sengaja **online-only** — mutasi stok harus atomik di server; dan Background Sync bukan fitur universal (Firefox/Safari tidak mendukung) — ada jalur manual.
- Logout tidak menghapus IndexedDB (`clearShellCaches()` hanya membersihkan cache SW) — transaksi offline selamat.

### 7.2 "Bagaimana memastikan tidak ada data transaksi ganda saat sync?"

**Jawaban ringkas:**
"Idempoten lewat kombinasi kunci unik di database dan pemeriksaan child row. Setiap transaksi lokal membawa `offlineGuid` yang disimpan sebagai `transactions.offline_id varchar(100) UNIQUE`. Insert yang mengulang akan memicu error `23505` unique violation — engine menganggapnya sebagai 'sudah mendarat', mengambil serverId yang sudah ada, dan melanjutkan; item pembayaran dan item transaksi hanya diinsert bila belum ada (dicek `count` dulu)."

**Detail teknis** (`lib/pos/sync.ts`):

```text
pushPendingTransactions()  → loop max 25 antrean; guard isPushing (anti re-entrancy)
pushTransaction()          → INSERT transactions (offline_id = offlineGuid)
                              error 23505 → SELECT .eq("offline_id", offlineGuid) → serverId existing
                              (retry timeout juga berakhir di jalur ini — tidak duplikat)
                            → pushChildRows: cek keberadaan items/payments sebelum insert
                            → markTransactionSynced(offlineGuid, {serverId, invoiceNumber})
Gagal                      → markTransactionError → tetap di antrean, retry berikutnya
```

- Konflik `invoice_number` (jarang, urutan concurrent) ditangani: baca kembali baris dengan `offline_id` yang sama → `resolveInvoiceNumber()` memperbaiki nomor → loop lanjut; maksimum 3 percobaan per transaksi.
- Lapisan defensif lain: nomor invoice dihasilkan **di server** (`next_invoice_number(branch_id)`, sekuensial per cabang per hari) — bukan di klien — sehingga dua perangkat tidak bersaing menghasilkan nomor.
- Di database: `audit_logs` append-only, `journal_items` CHECK debit/credit — konsistensi tidak bergantung pada klien.

### 7.3 "Bagaimana cara mencegah kecurangan absensi staf?"

**Jawaban ringkas:**
"Empat lapis: geofence yang dihitung ulang di server, selfie, rekonsiliasi laci kas, dan audit trail. Yang terpenting: koordinat yang dikirim browser hanyalah proposal — trigger Postgres `guard_attendance_geofence()` menghitung ulang jarak Haversine dari koordinat cabang dan menimpa hasilnya, jadi GPS palsu tidak lolos."

**Detail teknis:**

1. **Geofence otoritatif di DB**: TS `haversineMeters()` di `lib/hrm/geo.ts` dipakai untuk UX (radar, verdict `INSIDE/OUTSIDE/UNCERTAIN` — `UNCERTAIN` bila akurasi GPS lebih kasar dari radius), tetapi keputusan akhir dihitung ulang SQL `haversine_meters()` + trigger `guard_attendance_geofence()`: set `is_within_radius`, paksa `status = OUT_OF_RANGE`, dan verifikasi clock-out bila koordinat dikirim.
2. **Selfie wajib** (data `selfie_url`): jalur capture memaksa kamera nyata (`getUserMedia`, ideal 1280×960) + kompresi JPEG 720px q0.75; path objek per-user `<auth.uid>/...` di bucket privat `attendance-selfies` — karyawan tidak bisa mengganti foto milik orang lain.
3. **Rekonsiliasi kas harian**: `daily_cash_expected(branch_id, shift_date)` vs hitungan fisik via `computeReconciliation()` → selisih `SURPLUS/SHORTAGE` tercatat — mempersempit peluang manipulasi penjualan.
4. **Audit trail**: koreksi absensi oleh manajer (`hrm_attendance_override`) wajib melewati PIN policy + `logAttendanceAuditAction` → `audit_logs` yang tidak bisa diedit/dihapus (trigger `prevent_audit_mutation`).

### 7.4 "Bagaimana arsitektur akuntansi terintegrasi dengan POS?"

**Jawaban ringkas:**
"Setiap peristiwa bisnis menghasilkan jurnal double-entry otomatis dengan kode CoA tetap. Contoh penjualan POS: DR Kas 1-1000 sebesar total terkumpul; CR Pendapatan Jasa 4-1000 dan Pendapatan Produk 4-2000; CR Utang Pajak 2-2000 untuk PB1 10%; diskon dicatat sebagai beban 6-9000; HPP produk DR 5-1000. Jurnal divalidasi seimbang (debit = kredit) sebelum terpasang."

**Detail teknis:**

- **Dua jalur yang saling melengkapi**: (1) engine TS `lib/finance/auto-journal.ts` (`postPOSSale`, `postPurchaseOrder`, `postPurchaseReturn`, `postPayroll`, `postAssetDepreciation`, dispatcher `postAutoJournal()`) untuk laporan & pratinjau di UI; (2) **trigger SQL** di database untuk peristiwa yang menyentuh stok/pajak — mis. RTV APPROVED memicu `apply_purchase_return_effects()` yang langsung menerbitkan jurnal (DR 2-1000; CR 1-1300 retail / 1-1310 consumable) tanpa bisa dibatalkan dari klien.
- **CoA terpusat** di `chart_of_accounts` (kode `1-1000` Kas … `6-9000` Beban Lain) — semua jurnal merujuk `account_id`; `validateCoAAccounts()` mengecek kelengkapan akun wajib sebelum posting.
- **P&L, neraca, cashflow** dibangun dari agregasi `journal_entries`/`journal_items` per cabang & periode (`lib/finance/` + halaman `/erp-barber/finance`) — bukan hitungan ulang dari POS di sisi klien, sehingga angka laporan = angka buku besar.
- **Aset & depresiasi** ikut terintegrasi: penyusutan garis lurus bulanan (rumus di 4.6) diposting sebagai jurnal `ASSET_DEPRECIATION` (DR 6-4000 / CR 1-4100) — setiap periode.
- Integritas dijaga CHECK `journal_items` (debit/credit tidak boleh dua-duanya > 0) + `total_debit/credit` di header yang dihitung dari baris.

### 7.5 Pertanyaan lanjutan yang layak dipersiapkan

| Pertanyaan | Poin jawaban |
|---|---|
| Mengapa tidak pakai REST API tradisional? | Next.js Server Actions + PostgREST + RPC sudah cukup untuk app internal; mengurangi lapisan endpoint yang harus diamankan; RLS tetap menjadi otoritas akses data |
| Bagaimana multi-cabang dijaga? | `branch_id` di hampir semua tabel + RLS (`can_read/operate/manage_branch`) + middleware memfilter rute + Zustand `activeBranchId` |
| Bagaimana keamanan PIN? | bcrypt di Postgres (`pgcrypto`), lockout `pin_locked_until`, verifikasi server `verify_pin()`; PIN klien hanya gate UX |
| Bagaimana demo mode bekerja? | Env kosong → `isSupabaseConfigured() === false` → fixture `lib/*-demo.ts` + `lib/mock-data.ts`; berguna untuk onboarding & test UI |
| Apa trade-off offline-first? | Perlu strategi idempoten & resolusi konflik (diselesaikan via `offline_id` unik); Background Sync tidak universal (butuh fallback manual) |
| Bagaimana PWA didistribusikan? | `manifest.webmanifest` + `sw.js` (app-shell cache `barberx-shell-v2`); layar supply-chain sengaja tidak di-cache |

---

## Lampiran

### A. Environment Variables (`.env.example`)

| Variabel | Wajib? | Kegunaan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Mode live | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Mode live | Key publik (dibatasi RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | PIN, audit, rekonsiliasi, supply chain | **Server only** — jangan pernah di-prefix `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Email Auth | Default `http://localhost:3000` |
| `NEXT_PUBLIC_QRIS_MERCHANT_ID/PAN/NAME/CITY/MCC` | Opsional | QRIS dinamis; kosong = QR pratinjau berlabel demo |

### B. Setup Supabase (ringkas)

1. Buat project → isi `.env.local`.
2. Jalankan `supabase/migrations/*` berurutan (11 file) + `supabase/seed.sql`.
3. Buat akun staff di Dashboard Auth (metadata `full_name`, `role`, `branch_id`, `employee_code`) — trigger mengisi `public.users`.
4. Set PIN: `select public.set_user_pin((select id from auth.users where email='...'), '246810');`
5. Login di `/erp-barber` (email atau tab PIN 6 digit).

### C. Verifikasi & Alur Push (kewajiban proyek)

```bash
npx tsc --noEmit     # 0 error
npm run lint         # bersih
npm run build        # production build sukses
git add PROJECT_DOCUMENTATION.md
git commit -m "docs: generate complete interview technical documentation"
git push origin master
```

> Branch default repo: **`master`**.

### D. Checklist kejujuran dokumen ini

- [x] Struktur repo diverifikasi: tidak ada `src/**`, `types/**` root, `hooks/**` root — semua di `lib/<domain>/`.
- [x] Hanya 1 route handler (`/auth/callback`); klaim endpoint REST lain tidak ada — didokumentasikan apa adanya.
- [x] 28 tabel `public.*` dihitung dari DDL migrasi; angka "28 action gates" dikoreksi menjadi **21 action ID + 14 PIN-policy sensitive action** sesuai `lib/auth/rbac.ts` & `lib/pin-policy/types.ts`.
- [x] Konstanta disalin literal dari kode: `PB1_TAX_RATE=0.1`, `MANUAL_DISCOUNT_LIMIT=0.1`, `CATALOG_TTL_MS=15 menit`, `DEFAULT_CAPTURE={maxWidth:720, quality:0.75}`, `EARTH_RADIUS_METERS=6371000`, `DEMO_PINS`, `STEALTH_404_PATHS`.
- [x] `npx tsc --noEmit && npm run build` dijalankan sebelum commit.

### E. Batasan yang harus disebut saat interview (integritas)

1. PIN supervisor di UI demo memakai PIN hard-coded; kekuatan sebenarnya ada di `verify_pin()` server + trigger SQL.
2. Permission matrix & PIN policy disimpan di state klien untuk UX; otoritas final = RLS + trigger + service-role checks.
3. Tanpa env Supabase, sistem berjalan dalam mode demo (fixture) — bukan data produksi.
4. QRIS memerlukan NMID/PAN bank/PJSP agar payload EMVCo bisa dipindai; tanpa itu hanya pratinjau.
5. Tidak ada integrasi WhatsApp API untuk e-receipt (disebut di `docs/GAP_ANALYSIS_REPORT.md`).

---

*Dokumen disusun untuk materi wawancara teknis BarberX ERP — seluruh angka & nama fungsi diverifikasi ke source code per commit `0fab329`.*

