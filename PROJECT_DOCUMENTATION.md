# Dokumentasi Teknis Lengkap — BarberX ERP

> **Nama paket**: `barberx-erp` · **Repo**: `erp-barbershop` · **Branch default**: `master`
> **Dokumen ini**: proyek ini (bukan proyek lain). Semua klaim diverifikasi langsung dari source code.
>
> **Catatan penting tentang struktur nyata repo** (berbeda dari template outline umum):
>
> | Asumsi outline | Kenyataan di repo ini |
> |---|---|
> | Source di `src/**` | **Tidak ada folder `src/`**. Struktur root: `app/`, `components/`, `lib/`, `public/`, `supabase/`, `middleware.ts` |
> | API REST di `src/app/api/**` | **Tidak ada `app/api/**`** (kecuali 1 route handler auth). Akses data via **Supabase PostgREST langsung dari klien/server** + **Server Actions** |
> | Folder `src/hooks/`, `src/services/`, `src/types/` | Hooks/services/types hidup **di dalam `lib/<domain>/`** (mis. `lib/pos/hooks.ts`, `lib/finance/types.ts`) |
> | `drizzle.config.*`, SQLite | **Tidak ada**. DB = **Supabase PostgreSQL** via migrasi SQL di `supabase/migrations/` |
> | `app/api/pos/checkout` dst. | Checkout POS = **klien → Dexie (IndexedDB) → sync engine → Supabase** (offline-first), bukan endpoint REST |
>
> Dokumen ini menyesuaikan struktur 7 bagian yang diminta ke kenyataan kode di atas. Jangan mencari path yang tidak ada — semua path di bawah sudah dicek ada di repo.

---

## Daftar Isi

1. [Ikhtisar Arsitektur & Tech Stack](#1-ikhtisar-arsitektur--tech-stack)
2. [Peta Routing, Server Actions & Titik Akses Data](#2-peta-routing-server-actions--titik-akses-data)
3. [Referensi Fungsi, Metode & Services](#3-referensi-fungsi-metode--services)
4. [Skema Database & Model Data](#4-skema-database--model-data)
5. [Manajemen Role & Hak Akses (RBAC)](#5-manajemen-role--hak-akses-rbac)
6. [Konfigurasi, PWA & Alur Deploy](#6-konfigurasi-pwa--alur-deploy)
7. [Verifikasi & Auto-Push](#7-verifikasi--auto-push)

---

## 1. Ikhtisar Arsitektur & Tech Stack

### 1.1 Ringkasan Sistem

**BarberX ERP** adalah aplikasi PWA offline-first untuk barbershop multi-cabang. Prinsip inti: **semua operasional POS, absensi, dan catatan barber ditulis lebih dulu ke IndexedDB (Dexie) di perangkat**, lalu diunggah ke Supabase ketika jaringan tersedia. Aplikasi tetap bisa boot **tanpa backend** (mode demo memakai fixture `lib/*-demo` / `lib/mock-data.ts`).

### 1.2 Tech Stack

| Lapisan | Teknologi | Bukti di kode |
|---|---|---|
| Frontend framework | **Next.js 14.2.35** (App Router, TS strict) | `package.json` |
| Bahasa | TypeScript strict | `tsconfig.json`, `next build` 0 error |
| Styling | Tailwind CSS + Shadcn UI + Apple Glassmorphism | `tailwind.config.ts` (token `--radius`, `shadow.glass`, font SF), `components/ui/*` |
| State global | **Zustand** (persist) | `lib/stores/app-store.ts` |
| State server | Pola kolokasi Server/Client Components + fetch langsung Supabase (React Query terpasang di dependensi untuk masa depan) | `components/providers/*` |
| Offline storage | **Dexie.js** (IndexedDB) v2 + `dexie-react-hooks` | `lib/pos/dexie/db.ts` |
| Backend | **Supabase** (PostgreSQL + RLS, Auth, Storage) | `supabase/migrations/*`, `lib/supabase/*` |
| Auth SSR | `@supabase/ssr` (cookie httpOnly, refresh di middleware) | `lib/supabase/server.ts`, `middleware.ts` |
| PWA | Service worker sendiri `public/sw.js` + Background Sync API | `public/sw.js`, `lib/pwa/*` |
| Ikon & chart | Lucide React + Recharts | `components/bi/*` |
| Animasi | Framer Motion | `package.json` |
| Geofencing | Haversine di TS **dan** di PostgreSQL | `lib/hrm/geo.ts`, fungsi SQL `haversine_meters()` |

### 1.3 Arsitektur Offline-to-Cloud

```text
┌────────────────────────── Browser (PWA) ──────────────────────────┐
│  UI (App Router pages)                                            │
│    │                                                              │
│    ├─ POS checkout ──► Dexie `offlineTransactions` (synced=0)     │
│    ├─ Absensi ───────► Dexie `attendanceEvents` + selfie (dataUrl)│
│    ├─ Catatan barber ► Dexie `haircutNotes`                       │
│    ├─ Pengajuan cuti ► Dexie `leaveRequests`                      │
│    │                                                              │
│    ├─ useSyncTrigger (boot / online / interval 45s / SW ping)     │
│    │        │                                                     │
│    │        ▼                                                     │
│    │  lib/pos/sync.ts  &  lib/hrm/sync.ts                         │
│    │        │  idempoten via `offline_id` unique (PK = offlineGuid)│
│    │        ▼                                                     │
│    └──── Supabase PostgREST / RPC (anon key + RLS)               │
└───────────────────────────┬───────────────────────────────────────┘
                            ▼
              Supabase PostgreSQL (RLS, trigger, RPC)
              + Storage bucket privat (selfie, portfolio, RTV)
```

Aturan sinkronisasi yang dipakai konsisten di POS & HRM:

1. **Tulis lokal dulu** — antrean tersimpan di IndexedDB dengan `offlineGuid` (UUID) sebagai primary key.
2. **Unggah saat jaringan ada** — 4 pemicu: `boot`, `online`, `interval` (hanya bila ada antrean), ping service worker (`BARBERX_SYNC`).
3. **Idempoten** — kolom `offline_id varchar(100) unique` di Postgres; jika insert kena `23505` (unique violation) dianggap **sudah tersimpan**, bukan error.
4. **Tidak ada duplikasi child row** — `transaction_items` / `transaction_payments` hanya di-insert bila belum ada (dicek `count` dulu).
5. **Transaksi supply-chain (PO/RTV/Transfer) sengaja online-only** — nomor nota debet harus terbit tepat satu kali, jadi tidak boleh di-replay offline.
6. **Demo mode** — bila `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` kosong: `isSupabaseConfigured() === false`, semua layer jatuh ke fixture lokal, `npm run dev`/`build` tetap jalan.

### 1.4 Peta Direktori (Aktual)

```text
erp-barbershop/
├── middleware.ts                  # Guard Edge: stealth 404, refresh session, RBAC
├── next.config.mjs                # Redirects / → /company-profile, /admin & /login → /erp-barber
├── tailwind.config.ts             # Token glassmorphism (shadow.glass, font SF, radius)
├── public/
│   ├── sw.js                      # Service worker: app shell cache + Background Sync ping
│   ├── icons/icon.svg, icon-maskable.svg
├── app/
│   ├── layout.tsx                 # Root: ThemeProvider, aurora backdrop, ServiceWorkerRegister
│   ├── company-profile/page.tsx   # Landing publik
│   ├── auth/callback/route.ts     # SATU-SATUNYA route handler: PKCE code → session
│   ├── forbidden/page.tsx, offline/page.tsx
│   ├── (auth)/layout.tsx          # Shell login
│   ├── (dashboard)/               # Komponen klien per domain + Server Actions
│   │   ├── bi-page-client.tsx     # Dashboard BI (Recharts, heatmap jam sibuk)
│   │   ├── pos/actions.ts         # ★ Server Actions POS/PIN/rekonsiliasi
│   │   ├── supply-chain/actions.ts# ★ Server Actions supply-chain
│   │   ├── hrm/actions.ts         # ★ Server Actions HRM (audit + read DB)
│   │   └── <domain>/*-page-client.tsx (crm, finance, hrm, inventory, qc, reports, settings, assets)
│   └── erp-barber/
│       ├── page.tsx               # Alias login ERP
│       └── (erp)/
│           ├── layout.tsx         # getSessionContext → WorkspaceProvider + PinPolicyProvider
│           └── dashboard, pos (+transactions, reconciliation), purchasing (po, receive, rtv, transfer, vendors),
│               inventory (+categories, opname), attendance, payroll, barber, employees, executive,
│               finance (coa, journals, reports), crm (customers, membership, promos),
│               qc (inspections, reviews), assets, branches, users, settings
├── components/
│   ├── ui/ (Shadcn glass), layout/ (sidebar, header), providers/ (workspace, client)
│   ├── bi/, pos/, crm/, finance/, hrm/, inventory/, supply-chain/, quality-control/
│   ├── assets/, barber/, company/, settings/, media/, pin-policy/, pwa/, auth/
├── lib/
│   ├── supabase/  client.ts · server.ts · config.ts · middleware.ts
│   ├── auth/      rbac.ts · session.ts
│   ├── types/     workspace.ts
│   ├── stores/    app-store.ts (Zustand persist)
│   ├── pwa/       background-sync.ts · cache.ts · use-sync-trigger.ts
│   ├── pin-policy/types.ts · hooks.tsx
│   ├── media/     image.ts (pipeline foto bersama)
│   ├── mock-data.ts · bi-demo-data.ts · utils.ts (cn, formatRupiah, formatDate)
│   ├── pos/       types.ts · pricing.ts · promo.ts · qris.ts · receipt.ts · catalog-service.ts
│   │              sync.ts · hooks.ts · demo-catalog.ts
│   │              dexie/db.ts · dexie/repository.ts
│   ├── hrm/       types.ts · geo.ts · commission.ts · period.ts · repository.ts · sync.ts
│   │              selfie.ts · storage.ts · buckets.ts · hooks.ts
│   ├── finance/   types.ts · rules.ts · auto-journal.ts · demo.ts · demo-reports.ts
│   ├── supply-chain/ types.ts · rules.ts · journal.ts · storage.ts · buckets.ts · demo.ts
│   ├── crm/       types.ts · rules.ts · demo.ts
│   ├── quality-control/ types.ts · rules.ts · demo.ts
│   └── assets/    types.ts · rules.ts · demo.ts
├── supabase/
│   ├── README.md
│   ├── migrations/  11 file SQL (enum → tabel → index → fungsi/trigger → RLS → storage → POS → HRM → supply-chain)
│   └── seed.sql      Data referensi idempoten (4 cabang, katalog, CoA, aset, stok awal)
├── docs/  PRD.md · TRD.md · GAP_ANALYSIS_REPORT.md
```

> **Tidak ada** `src/`, `types/` root, `hooks/` root, `services/` root, `db/`, `drizzle.config.*`, dan **tidak ada** `app/api/**` selain `auth/callback`.

---

## 2. Peta Routing, Server Actions & Titik Akses Data

### 2.1 Fakta arsitektur: tidak ada endpoint REST `/api/**`

Pencarian seluruh `app/**/route.ts` menemukan **hanya satu** route handler:

| Route Handler | Method | File | Auth | Fungsi |
|---|---|---|---|---|
| `/auth/callback` | `GET` | `app/auth/callback/route.ts` | Publik (PKCE) | Menukar `?code=` Supabase Auth menjadi session cookie; parameter `next` (default `/`); gagal → redirect `/login` |

Sisanya bukan REST API. Pola akses data proyek:

| Pola | Contoh | Keamanan |
|---|---|---|
| **Klien → PostgREST langsung** (anon key) | `syncCatalog()`, `pushTransaction()`, `flushHrmQueue()` | RLS per tabel |
| **Server Actions** (`"use server"`) | PIN manager, void/refund, PO/RTV/Transfer, rekonsiliasi kas | Session + service-role key server-side + guard SQL |
| **RPC/trigger database** | `verify_pin()`, `receive_purchase_order()`, `apply_purchase_return_effects()` | `security definer` + grant terbatas |
| **Route handler** | `/auth/callback` | PKCE exchange |

### 2.2 Server Actions — POS & Fraud Control

File: **`app/(dashboard)/pos/actions.ts`** (`"use server"`). Semua aksi sensitif funnel ke `authorizeManager()`; PIN diverifikasi **server-side** via RPC `verify_pin` dengan **service-role key**, sehingga klien yang dimanipulasi tidak bisa membuat otorisasi sendiri. Database juga memeriksa ulang lewat trigger `guard_transaction_discount()`.

| Fungsi | Input (JSON) | Return | Guard |
|---|---|---|---|
| `authorizeManagerPinAction` | `{ identifier: string (email/HP/kode karyawan), pin: string (6 digit), action: string, branchId: string, context?: Record<string,unknown> }` | `AuthorizeResult = { ok:true, authorization: ManagerAuthorization, message } \| { ok:false, message }` | Session aktif; `SUPABASE_SERVICE_ROLE_KEY` wajib; tanpa Supabase → demo `isDemo:true` |
| `applyTransactionActionAction` | `{ transactionId, action: "VOID" \| "REFUND", reason: string, authorization: ManagerAuthorization }` | `VoidRefundResult` | Manager role + otorisasi PIN valid; update `transactions.status` + `void_reason` + `approved_by_manager_id`; audit `log_audit` |
| `fetchExpectedCashAction` | `{ branchId: string, shiftDate: string }` | `ExpectedCashResult` | Read; memanggil RPC `daily_cash_expected()`; fallback ke jumlah lokal bila demo |
| `submitCashReconciliationAction` | `{ branchId, openingAmount, actualPhysicalAmount, notes, shiftDate, localExpectedSalesCash }` | `ReconciliationResult` | Hitung ulang server-side; cabang sendiri (kecuali SUPER_ADMIN); insert `cash_reconciliations` + audit |

Contoh alur sukses `applyTransactionActionAction` (abstraksi dari kode):

```json
// Request (Server Action payload)
{
  "transactionId": "<uuid>",
  "action": "VOID",
  "reason": "Salah input pelanggan",
  "authorization": {
    "managerId": "<uuid>", "managerName": "Andi Wijaya",
    "role": "BRANCH_MANAGER", "action": "VOID_TRANSACTION",
    "isDemo": false, "authorizedAt": "2026-10-06T09:00:00Z"
  }
}
// Response sukses
{ "ok": true, "status": "VOID", "message": "Transaksi dibatalkan." }
// Response error (400-an level bisnis)
{ "ok": false, "message": "Otorisasi manager tidak valid." }
```

### 2.3 Server Actions — Supply Chain

File: **`app/(dashboard)/supply-chain/actions.ts`** (1353 baris). Kontrak: **tidak ada aritmetika inventaris/jurnal di aplikasi** — semua dihitung oleh RPC/trigger Postgres (migrasi 12). Mutasi **online-only** (tidak lewat antrean Dexie).

| Fungsi | Input utama | Return | Catatan |
|---|---|---|---|
| `fetchPurchasingOverviewAction` | `{ branchId }` | vendors, inventory, purchaseOrders, reorderCandidates | Read; demo → `isDemo:true` |
| `generateAutoReorderAction` | `{ branchId }` | `AutoReorderResult { created[], skipped[] }` | RPC `generate_auto_reorder_pos()` |
| `createPurchaseOrderAction` | `{ branchId, vendorId, notes, lines: DraftLine[] }` | PO tersimpan | RPC `create_purchase_order()` + `next_po_number()` |
| `issuePurchaseOrderAction` | `{ purchaseOrderId }` | status ORDERED | RPC `issue_purchase_order()` |
| `receivePurchaseOrderAction` | `{ purchaseOrderId, receipts: ReceiptInput[] }` | stok bertambah | RPC `receive_purchase_order(p_receipts jsonb)` — mutasi stok di trigger |
| `fetchReturnsWorkspaceAction` | `{ branchId }` | daftar RTV + PO terkait | Read |
| `fetchReturnableLinesAction` | `{ purchaseOrderId }` | `ReturnablePoLine[]` | RPC `returnable_po_lines()` |
| `createPurchaseReturnAction` | `{ purchaseOrderId, branchId, reason: ReturnReason, lines, proofPhotoUrl? }` | RTV DRAFT | Upload bukti ke bucket `rtv-evidence` |
| `transitionPurchaseReturnAction` | `{ purchaseReturnId, to: ReturnStatus }` | status baru | Guard transisi + `apply_purchase_return_effects()` (jurnal DR 2-1000, CR 1-1300/1-1310) |
| `fetchTransfersWorkspaceAction` | `{ branchId }` | transfer masuk/keluar | Read |
| `createStockTransferAction` | `{ sourceBranchId, targetBranchId, notes, lines }` | transfer PENDING | RPC `create_stock_transfer()` + `next_transfer_number()` |
| `transitionStockTransferAction` | `{ transferId, to: TransferStatus }` | status baru | APPROVED/SHIPPED/RECEIVED memindah stok via trigger |
| `fetchReturnJournalAction` | `{ purchaseReturnId }` | `JournalPreview \| null` | Membaca `journal_entries`/`journal_items` yang sudah diposting DB |

### 2.4 Server Actions — HRM

File: **`app/(dashboard)/hrm/actions.ts`**. Catatan desain di kode: **clock-in/out, cuti, dan catatan rambut TIDAK ditulis lewat Server Action** — melainkan ke antrean Dexie lalu `lib/hrm/sync.ts`, karena absensi terjadi di area tanpa sinyal stabil. Yang di Server Action: **jejak audit** (wajib server agar tepercaya) dan **read yang butuh view database**.

| Fungsi | Input | Return | Fungsi |
|---|---|---|---|
| `logAttendanceAuditAction` | `{ branchId, kind: CLOCK_IN\|CLOCK_OUT, status, distanceMeters, accuracyMeters, isWithinRadius, outOfRangeOverride, capturedAt }` | `{ ok, isDemo, message }` | RPC `log_audit` → `audit_logs` (mencatat override geofence) |
| `fetchTeamAttendanceAction` | `{ branchId, date? }` | `TeamAttendanceRow[]` + selfie signed URL | Read `attendances` join `users` |
| `fetchCommissionTiersAction` | — | `CommissionTier[]` | Read `commission_tiers`; demo → `DEMO_COMMISSION_TIERS` |
| `fetchBarberMonthAction` | `{ barberId, month? }` | `BarberMonthlySummary { revenue, commission, transactions, services, dailySeries }` | Agregat `transactions`+`transaction_items` per bulan lokal; `summary:null` → UI fallback ke data perangkat |

### 2.5 Peta Routing Halaman (App Router)

Semua halaman ERP berada di bawah `/erp-barber/*` dan dijaga middleware + `ROUTE_ACCESS`.

| URL | File | Ringkasan |
|---|---|---|
| `/company-profile` | `app/company-profile/page.tsx` | Landing publik (redirect target `/`) |
| `/erp-barber` | `app/erp-barber/page.tsx` | Pintu login ERP (sudah login → redirect home per role) |
| `/erp-barber/dashboard` | `...(erp)/dashboard/page.tsx` | Executive BI (Recharts + heatmap jam sibuk) |
| `/erp-barber/pos` | `...(erp)/pos/page.tsx` | Kasir offline-first (grid cepat, cart, checkout, QRIS, print) |
| `/erp-barber/pos/transactions` | `.../pos/transactions/page.tsx` | Riwayat transaksi (synced/pending/void) |
| `/erp-barber/pos/reconciliation` | `.../pos/reconciliation/page.tsx` | Handover laci kas |
| `/erp-barber/purchasing/po` · `/receive` · `/vendors` | `.../purchasing/*/page.tsx` | PO, penerimaan barang, vendor |
| `/erp-barber/purchasing/rtv` | `.../purchasing/rtv/page.tsx` | Return to Vendor |
| `/erp-barber/purchasing/transfer` | `.../purchasing/transfer/page.tsx` | Transfer stok antar cabang |
| `/erp-barber/inventory` (+ `/categories`, `/opname`) | `.../inventory/*/page.tsx` | Inventaris, kategori, stock opname |
| `/erp-barber/attendance` | `.../attendance/page.tsx` | Absensi GPS + selfie (geofence) |
| `/erp-barber/payroll` | `.../payroll/page.tsx` | Payroll & komisi barber |
| `/erp-barber/barber` | `.../barber/page.tsx` | Portal mandiri barber (komisi, absensi, cuti, portofolio) |
| `/erp-barber/employees` | `.../employees/page.tsx` | Master karyawan |
| `/erp-barber/executive` | `.../executive/page.tsx` | Laporan executive lintas cabang |
| `/erp-barber/finance/coa` · `/journals` · `/reports` | `.../finance/*/page.tsx` | CoA, jurnal, P&L/neraca/arus kas |
| `/erp-barber/crm/customers` · `/membership` · `/promos` | `.../crm/*/page.tsx` | Pelanggan, membership, promo happy hour |
| `/erp-barber/qc/inspections` · `/reviews` | `.../qc/*/page.tsx` | Inspeksi SOP & rating pelanggan |
| `/erp-barber/assets` | `.../assets/page.tsx` | Aset + penyusutan garis lurus |
| `/erp-barber/branches` · `/users` · `/settings` | `.../branches|users|settings/page.tsx` | Cabang, pengguna & role, preferensi |
| `/forbidden` · `/offline` | `app/forbidden/page.tsx`, `app/offline/page.tsx` | Ditolak RBAC & fallback offline |

---

## 3. Referensi Fungsi, Metode & Services

### 3.1 Lapisan Supabase Client (`lib/supabase/`)

| Fungsi | File | Parameter | Return | Kegunaan |
|---|---|---|---|---|
| `isSupabaseConfigured()` | `config.ts` | — | `boolean` | True bila URL + anon key terisi; penentu demo mode |
| `hasServiceRoleKey()` | `config.ts` | — | `boolean` | True bila `SUPABASE_SERVICE_ROLE_KEY` ada (wajib untuk PIN login) |
| `createSupabaseBrowserClient()` | `client.ts` | — | `SupabaseClient` | Klien browser anon; **throw** bila belum dikonfigurasi |
| `tryCreateSupabaseBrowserClient()` | `client.ts` | — | `SupabaseClient \| null` | Varian tidak-throw untuk UI yang degrade |
| `createSupabaseServerClient()` | `server.ts` | — | `SupabaseClient` | Request-scoped, cookie `@supabase/ssr`; dipakai RSC & Server Action |
| `tryCreateSupabaseServerClient()` | `server.ts` | — | `SupabaseClient \| null` | Varian aman demo mode |
| `createSupabaseServiceClient()` | `server.ts` | — | `SupabaseClient` | Service-role; **bypass RLS**; hanya PIN verify, seeding, job terjadwal; tidak pernah boleh di bundle klien |
| `getAuthContext(request)` | `lib/supabase/middleware.ts` | `NextRequest` | `{ response, auth: { userId, email, role } \| null }` | Refresh cookie + resolve role (`app_metadata.role` dulu, fallback 1 read `public.users`) |

### 3.2 Auth & Session

| Fungsi | File | Keterangan |
|---|---|---|
| `getSessionContext()` | `lib/auth/session.ts` | `server-only`. Baca profil (`public.users`, harus `is_active`) + daftar `branches` (sudah terfilter RLS) → `{ user: WorkspaceUser, branches: WorkspaceBranch[] }` atau `null` (demo/tanpa sesi) |
| `getSessionRole()` | `lib/auth/session.ts` | Wrapper: hanya `UserRole \| null` |
| `initialsFromName(name)` | `lib/auth/session.ts` | Inisial 2 huruf, fallback `"BX"` |
| `canAccessPath(role, pathname)` | `lib/auth/rbac.ts` | Longest-prefix match terhadap `ROUTE_ACCESS`; path tanpa aturan = semua staf terautentikasi |
| `homePathForRole(role)` | `lib/auth/rbac.ts` | `ROLE_HOME` landing per role |
| `isPublicPath(pathname)` | `lib/auth/rbac.ts` | Cek `PUBLIC_ROUTES` |
| `hasModulePermission(role, module, matrix)` | `lib/auth/rbac.ts` | Izin menu (dynamic matrix) |
| `hasActionPermission(role, actionId, matrix)` | `lib/auth/rbac.ts` | Izin aksi granular (PIN gate) |

Alur middleware (`middleware.ts`): stealth 404 untuk path internal tanpa session → redirect login aktif ke home role → `/erp-barber/*` wajib auth → `canAccessPath` gagal → redirect `/forbidden?path=...`.

### 3.3 Dexie DB & Sync Engine

**`lib/pos/dexie/db.ts`** — kelas `BarberXLocalDB extends Dexie`, nama DB `"BarberXLocalDB"`:

| Fungsi | Signature | Keterangan |
|---|---|---|
| `isLocalDbAvailable()` | `() => boolean` | Cek `window` + `indexedDB` (aman di SSR) |
| `getLocalDb()` | `() => BarberXLocalDB` | Singleton lazy; throw di server |
| `newOfflineGuid()` | `() => string` | `crypto.randomUUID()` dengan fallback |
| `todayKey(date?)` | `() => string` | Kunci hari lokal `YYYY-MM-DD` |

**`lib/pos/dexie/repository.ts`** — API IndexedDB POS (browser only):

| Fungsi | Signature ringkas |
|---|---|
| `getSyncState` / `setSyncState` | `(key) => string \| null` / `(key, value) => void` |
| `getCatalogMeta` / `markCatalogSynced` | Metadata seed + TTL katalog per cabang |
| `replaceCatalog(categories, products)` | Transaksi clear + `bulkPut` |
| `ensureCatalogSeeded()` | Seed `DEMO_CATEGORIES/DEMO_PRODUCTS` bila kosong |
| `enqueueTransaction(tx)` | `put` ke `offlineTransactions` |
| `listPendingTransactions(limit=25)` | Filter `synced = 0` |
| `markTransactionSynced(guid, {serverId, invoiceNumber})` / `markTransactionError(guid, message)` | Update status antrean + hitung `syncAttempts` (error dipotong 300 char) |
| `updateLocalTransactionStatus(guid, status, voidReason, manager?)` | Void/refund lokal |
| `listTransactionsForDay(branchId, date?)` / `summarizeDay(branchId, date?)` | Roll-up harian lokal (mirror `daily_cash_expected()`) |

**`lib/pos/sync.ts`** — engine sinkron POS:

| Fungsi | Signature | Keterangan |
|---|---|---|
| `syncCatalog(branchId)` | `→ CatalogSyncResult { skipped, updated, message }` | Pull `product_categories`, `products` (is_active), `branch_inventory` stok cabang → `replaceCatalog` + `markCatalogSynced`; TTL 15 menit |
| `pushTransaction(supabase, tx)` (internal) | `→ Promise<void>` | Cek produk demo (SKU non-UUID ditolak); lookup `offline_id`; RPC `next_invoice_number`; insert `transactions` (retry 3×, tangani `23505`); `pushChildRows` items+payments bila belum ada |
| `pushPendingTransactions()` | `→ SyncOutcome { attempted, uploaded, skipped, message }` | Flush antrean (max 25); butuh login Supabase; guard `isPushing` anti-rekursi |
| `runOfflineSync(branchId, {forceCatalog?})` | `→ FullSyncResult` | Katalog (bila stale/ganti cabang) lalu antrean transaksi |

**`lib/hrm/sync.ts`** — engine sinkron HRM (kontrak sama):

| Fungsi | Keterangan |
|---|---|
| `pushAttendanceEvent` | Upload selfie dulu ke bucket `attendance-selfies`; CLOCK_IN → insert `attendances` (selfie path wajib); CLOCK_OUT → cari baris shift (`serverAttendanceId` atau query `clock_out IS NULL`) lalu update |
| `pushLeaveRequest` | Insert `leave_requests` (unik `offline_id`; `23505` = sukses) |
| `pushHaircutNote` | Cari/buat `customers` (by phone) → insert `barber_haircut_notes` + foto portfolio |
| `flushHrmQueue()` | `→ HrmSyncOutcome`; flush paralel antrean ketiga; guard `isFlushing` |

**`lib/pwa/use-sync-trigger.ts`** — pemicu bersama:

| Hook | Return | Pemicu |
|---|---|---|
| `useOnlineStatus()` | `boolean` | Event `online`/`offline` |
| `useSyncTrigger({ onSync, enabled?, hasPendingWork?, intervalMs=45000 })` | `boolean` (isOnline) | `boot`, transisi offline→online, interval 45s (hanya bila `hasPendingWork`), pesan SW `{type:"BARBERX_SYNC"}` |

**`lib/pwa/background-sync.ts`**: `supportsBackgroundSync()`, `requestBackgroundSync(tag="barberx-sync") → boolean` (Chromium only; gagal = no-op, halaman yang flush).

**`lib/pwa/cache.ts`**: `clearShellCaches()` — hapus Cache Storage saat logout; **IndexedDB queue sengaja tidak dihapus** agar transaksi offline selamat.

### 3.4 POS & Transaction Engine

**`lib/pos/pricing.ts`** — sumber kebenaran tunggal matematika keranjang (sidebar, dialog checkout, dan struk tidak boleh berbeda):

| Fungsi | Signature | Aturan |
|---|---|---|
| `PB1_TAX_RATE` | `0.1` | Pajak PB1 jasa 10% (konstanta tunggal) |
| `MANUAL_DISCOUNT_LIMIT` | `0.1` | Diskon manual > 10% butuh PIN manager |
| `roundCurrency(v)` | `number` | Pembulatan rupiah (`Math.round`) |
| `toCartLine(product)` | `CartLine` | Baris keranjang baru (qty 1) |
| `lineGross(line)` / `lineCommission(line)` | `number` | Komisi barber = gross × `commissionRate`%; **CONSUMABLE tidak berkomisi** |
| `computeCartTotals(input)` | `CartTotals` | `subtotal`, `discountPercent = min(100, promo + manual)`, `discountAmount`, `taxableBase = max(0, subtotal − diskon)`, `taxAmount = taxableBase × rate`, `total = taxableBase + tax`, `commissionTotal` |
| `requiresManagerAuthorization(subtotal, discountAmount)` | `boolean` | Strictly > 10% |
| `validateSplits(splits, total)` | `SplitValidation` | Split harus pas; pesan kurang/lebih dalam Rupiah |
| `computeChange(paid, total)` | `number` | Kembalian (min 0) |
| `toPaymentMethod(splits)` | `"CASH"\|"QRIS"\|"EDC"\|"SPLIT"` | Deteksi metode dominan |
| `computeReconciliation({openingAmount, expectedSalesCash, actualPhysicalAmount})` | `CashReconciliation` | `expectedDrawer = opening + cash`; status `BALANCED/SURPLUS/SHORTAGE` |
| `formatRupiahInput(raw)` | `number` | Parse input angka bebas format |

**`lib/pos/promo.ts`** — mesin promo deklaratif berbasis jam:

| Fungsi | Keterangan |
|---|---|
| `PROMO_RULES` | `HAPPY_HOUR_15` (14–17, layanan ≥ Rp40.000), `EARLY_BIRD_10` (<11), `RETAIL_BUNDLE_5` (≥2 item retail) |
| `evaluatePromos(lines, now?, rules?)` | `EligiblePromo[]` urut diskon terbesar; scope `SERVICE` vs `ALL`; window jam inklusif-start/eksklusif-end |
| `resolveBestPromo(lines, now?)` | Promo terbaik atau `null` |

**`lib/pos/qris.ts`** — QRIS dinamis EMVCo TLV:

| Fungsi | Keterangan |
|---|---|
| `QRIS_MERCHANT` | Dari env `NEXT_PUBLIC_QRIS_*`; MCC default `7230` |
| `isQrisConfigured()` | True bila `merchantId` terisi; selain itu UI menandai QR sebagai pratinjau struktural |
| `crc16ccitt(payload)` | Tag 63 EMVCo (init 0xFFFF, poly 0x1021) |
| `buildDynamicQrisPayload({amount, reference, merchant?})` | Payload tag 00/01/26/52/53/54/58/59/60/62/63; amount dalam format `NNNN.NN` |
| `describeQrisMerchant()` | Ringkasan tampilan |

**`lib/pos/receipt.ts`** — cetak struk 40 kolom:

| Fungsi | Keterangan |
|---|---|
| `toPrintableAscii(value)` | Peta karakter non-ASCII ke ASCII ESC/POS-safe |
| `buildReceiptText(tx, meta)` | Teks struk; ref lokal `REF-LOKAL-<guid8>` bila belum ada nomor invoice |
| `printReceiptViaSystemDialog(text)` | Cetak via iframe + dialog OS (USB/Bluetooth OS-level) |
| `supportsWebUsbPrinting()` / `printReceiptViaWebUsb(text)` | ESC/POS mentah via WebUSB (Chrome/Edge; vendor ID printer umum) |

**`lib/pos/catalog-service.ts`** — CRUD katalog lokal-first (tulis langsung ke IndexedDB; grid POS memakai `useLiveQuery`): `listCategories`, `addCategory`, `updateCategory`, `deleteCategory` (lepas produk dulu), `listAllProducts`, `addCatalogItem`, `updateCatalogItem`, `deleteCatalogItem`, `toggleCatalogItemActive`.

### 3.5 HRM Engine

**`lib/hrm/geo.ts`** — geofencing (browser hanya *proposal*; `guard_attendance_geofence()` di Postgres menghitung ulang):

| Fungsi | Keterangan |
|---|---|
| `haversineMeters(a, b)` | Jarak great-circle (R = 6.371.000 m), dibulatkan ke meter |
| `getCurrentReading(options?)` | Promise Geolocation API; pesan error berbahasa Indonesia per `GeolocationPositionError.code` |
| `bearingDegrees(from, to)` | Arah kompas 0–360° (penanda radar) |
| `checkGeofence(reading, target)` | `{distanceMeters, isWithinRadius, isAccuracySuspect, verdict: INSIDE/OUTSIDE/UNCERTAIN}` — `UNCERTAIN` bila akurasi GPS > radius |
| `formatDistance(m)` | `"850 m"` / `"1,20 km"` |

**`lib/hrm/commission.ts`** — komisi progresif per revenue band:

| Fungsi | Keterangan |
|---|---|
| `resolveActiveTier(revenue, tiers)` | Tier dengan `minRevenue ≤ revenue` terbesar |
| `resolveNextTier(active, tiers)` | Tier berikutnya atau null (tier tertinggi) |
| `computeCommissionProgress(input)` | `CommissionProgress` lengkap: milestone, progress%, sisa, bonus, label (mis. `"82% menuju Tier 3 — Elite"`) |
| `buildDailySeries(rows, reference?)` | Bucket revenue per hari dalam bulan (chart) |
| `DEMO_COMMISSION_TIERS` | Tier 1 Starter 0–15jt 10%; Tier 2 Growth 15–30jt 12% + bonus 250rb; Tier 3 Elite >30jt 15% + bonus 750rb (mirror `seed.sql`) |

**`lib/hrm/period.ts`** — kunci hari/bulan **lokal** (06:00 WIB ≠ hari UTC sebelumnya): `localDayKey`, `monthKeyOf`, `monthLabelOf`, `monthBounds` (bounds ISO untuk filter `gte`/`lt`), `formatClockTime`, `formatWorkedDuration`, `formatDateKey`, `humanizeAttendanceStatus/LeaveType/LeaveStatus`, `dayKeyFromNow(offset)`.

**`lib/hrm/repository.ts`** (Dexie): `enqueueAttendanceEvent`, `listPendingAttendanceEvents`, `markAttendanceSynced/Error`, `listAttendanceEventsForDay`, `deriveShift(events) → AttendanceShift`, `enqueueLeaveRequest`, `listLeaveRequestsForUser`, `markLeaveRequestSynced/Error`, `updateLeaveRequestStatus`, `enqueueHaircutNote`, `listHaircutNotesForBarber`, `listPendingHaircutNotes`, `markHaircutNoteSynced/Error`, `summarizeLocalBarberMonth(barberId, monthDate?)`.

**`lib/hrm/selfie.ts` + `lib/media/image.ts`** — pipeline foto bersama (attendance, portofolio, bukti RTV): `startCamera(facingMode="user")`, `stopCamera`, `captureSelfie(video)`, `toCapture` (downscale `maxWidth=720`, JPEG `quality=0,75` → ~60–120 kB), `imageFileToCapture(file)`, `dataUrlToBlob(dataUrl)`.

**`lib/hrm/storage.ts`**: `uploadAttendanceSelfie`, `uploadPortfolioPhoto` (path `<uid>/<file>.jpg` = aturan RLS bucket), `createSignedPhotoUrl(bucket, path, expires=3600)`. Bucket: `attendance-selfies`, `barber-portfolio` (`lib/hrm/buckets.ts`).

### 3.6 Finance & Journaling Engine

**`lib/finance/auto-journal.ts`** — pembentuk jurnal double-entry seimbang (kode akun mengikuti CoA seed):

| Fungsi | Entri (DR/CR ringkas) |
|---|---|
| `postPOSSale(acc, input)` | DR Kas (1-1000) total collected; DR HPP (5-1000) bila ada produk; CR Pendapatan servis (4-1000)/produk (4-2000); CR Utang pajak (2-2000) PB1; DR Beban lain (6-9000) diskon |
| `postPurchaseOrder` | DR Persediaan (1-2000) total; CR Utang usaha (2-1000) payable |
| `postPurchaseReturn` | DR Utang usaha (2-1000) pengurangan; CR Persediaan (1-2000) retur |
| `postPayroll` | DR Beban gaji (6-1000) pokok+komisi+bonus; CR Kas (1-1000) total |
| `postAssetDepreciation` | DR Beban penyusutan (6-4000); CR Akum penyusutan (1-4100) |
| `postAutoJournal(acc, input)` | Dispatcher bertipe `AutoJournalInput` |
| `validateCoAAccounts(acc)` | Daftar kode akun wajib yang belum ada |

**`lib/finance/rules.ts`**: `ACCOUNT_TYPE_META`, `JOURNAL_SOURCE_META` (9 sumber), `groupCoAByType`, `filterActiveAccounts`, `computeNetIncome` (revenue − COGS − expenses).

**`lib/finance/demo-reports.ts`**: fixture `DEMO_PL`, `DEMO_BALANCE_SHEET`, `DEMO_CASH_FLOW`, `DEMO_OPEX`, `DEMO_FINANCE_KPIS` untuk mode tanpa backend.

### 3.7 Supply Chain Rules

**`lib/supply-chain/rules.ts`** — state machine murni (server & UI memakai fungsi yang sama):

| Area | Fungsi/const penting |
|---|---|
| PO | `PO_STATUS_META` (DRAFT→ORDERED→RECEIVED + PARTIALLY_RECEIVED/CANCELLED), `canIssuePo`, `canReceivePo`, `computePoTotal` |
| RTV | `RETURN_STATUS_META`, `RETURN_FLOW`, alasan `DEFECTIVE/WRONG_ITEM/EXPIRED/DAMAGED_IN_TRANSIT` |
| Transfer | `TRANSFER_STATUS_META`, `nextTransferAction`, `canRejectTransfer` (hanya PENDING/APPROVED) |
| Auto-reorder | `groupReorderCandidates(candidates, unitCostByProduct)` → `{groups, unmapped, blocked}` (mirror `create_auto_reorder_drafts()`), `stockSeverity`, `suggestedReorderQty`, `toOrderPayload` |

**`lib/supply-chain/journal.ts`** — preview jurnal RTV yang sama dengan `apply_purchase_return_effects()`: **DR 2-1000 Utang Usaha**, **CR 1-1300 Persediaan Retail**, **CR 1-1310 Persediaan Consumable** (konsumen dipisah; deteksi SKU prefix `CSM-`/regex nama produk).

**`lib/supply-chain/storage.ts`**: `uploadRtvEvidence({userId, dataUrl, createdAt})`, `createSignedEvidenceUrl(path)` — bucket `rtv-evidence`.

### 3.8 CRM, Quality Control, Aset

| Modul | File | Fungsi utama |
|---|---|---|
| CRM | `lib/crm/rules.ts` | `TIER_THRESHOLDS` (Bronze/Silver 500pts+10 visit/Gold 2000+30/Platinum 5000+60), `computeTier`, `pointsFromSpend` (5 poin / Rp10.000), `REFERRAL_BONUS=50`, `REDEMPTION_RATE=100 poin = Rp1.000`, `deductMembershipSession` (kuota habis → `NONE`), `isHappyHourActive(promo, now)`, `shouldEscalate(rating<3)`, `severityFromRating` |
| QC | `lib/quality-control/rules.ts` | `DEFAULT_SOP_CHECKLIST` (17 item, 5 kategori K3/higiene/sanitasi), `aggregateBarberRatings`, `inspectionPassRate` (PASS vs non-N/A) |
| Aset | `lib/assets/rules.ts` | `calcMonthlyDepreciation = (harga − sisa) / umur_bulan` (garis lurus), `calcAgeMonths`, `calcCurrentValue`, `calcAccumulatedDepreciation`, `isOverdue`, `daysUntilMaintenance` |

### 3.9 Custom React Hooks

Karena repo tidak punya folder `hooks/` terpusat, berikut daftar lengkap hook di `lib/**`:

| Hook | File | State / Method yang dikembalikan |
|---|---|---|
| `useWorkspace()` | `components/providers/workspace-provider.tsx` | `{ user, branches, activeBranch, activeBranchId, setActiveBranchId, dataSource, setUserRole, permissionMatrix, setRolePermissions, actionPermissionMatrix, setRoleActionPermissions, customRoles, addCustomRole, updateCustomRole, deleteCustomRole, allRoleKeys, getRoleLabel }` |
| `useCatalogProducts()` | `lib/pos/hooks.ts` | `PosProduct[]` live (hanya `isActive`) |
| `useCatalogCategories()` | `lib/pos/hooks.ts` | `PosCategory[]` urut nama |
| `usePendingCount()` | `lib/pos/hooks.ts` | `number` antrean POS belum sync |
| `useDayTransactions(branchId)` | `lib/pos/hooks.ts` | `LocalTransaction[]` hari ini (lokal) |
| `useOfflineSync({branchId, enabled?})` | `lib/pos/hooks.ts` | `{ isOnline, pendingCount, isSyncing, catalogSize, lastMessage, syncNow(forceCatalog?) }` |
| `useAttendanceDay(userId)` | `lib/hrm/hooks.ts` | `{ events, shift: AttendanceShift }` |
| `useLeaveRequests(userId)` | `lib/hrm/hooks.ts` | `LocalLeaveRequest[]` |
| `useHaircutNotes(barberId)` | `lib/hrm/hooks.ts` | `LocalHaircutNote[]` |
| `useLocalBarberMonth(barberId)` | `lib/hrm/hooks.ts` | `BarberMonthlySummary` dari antrean perangkat |
| `usePendingHrmCount()` | `lib/hrm/hooks.ts` | Jumlah antrean absensi+cuti+catatan |
| `useHrmSync(enabled?)` | `lib/hrm/hooks.ts` | `{ isOnline, pendingCount, isSyncing, lastMessage, syncNow() }` |
| `usePinPolicy()` | `lib/pin-policy/hooks.tsx` | `{ policy, isPinRequired, getMinRole, userCanAuthorize, toggleAction, setMinRole, setPolicy, resetPolicy, auditLog, recordAudit }` (persist `localStorage`) |
| `useOnlineStatus()` | `lib/pwa/use-sync-trigger.ts` | `boolean` |
| `useSyncTrigger(options)` | `lib/pwa/use-sync-trigger.ts` | `boolean` + pemicu 4 mode |

Store global Zustand **`useAppStore`** (`lib/stores/app-store.ts`, key `barberx-app-store`): `activeBranchId`, `shiftOpen`, `offlineQueue[]` + `enqueueOffline/removeOffline/clearOfflineQueue/markOfflineSynced/markOfflineFailed`, `sidebarCollapsed`, `posSearchQuery` (hanya state non-server yang di-persist).

---

## 4. Skema Database & Model Data

### 4.1 Sumber skema

Seluruh DDL hidup di **`supabase/migrations/`** (11 file, urut kronologis). **Tidak ada ORM** — tidak ada Prisma/Drizzle. Aplikasi memanggil PostgREST/RPC langsung. `supabase/seed.sql` = data referensi idempoten (TIDAK membuat auth user; akun staf dibuat via Supabase Auth lalu trigger `on_auth_user_created` menyalin ke `public.users`).

| File migrasi | Isi |
|---|---|
| `..._000000_extensions_and_enums.sql` | `pgcrypto` (schema `extensions`); 6 enum |
| `..._000100_core_tables.sql` | branches, users, attendances, product_categories, products, branch_inventory |
| `..._000200_supply_chain_tables.sql` | vendors, purchase_orders(+items), purchase_returns(+items), stock_transfers(+items) |
| `..._000300_sales_crm_quality_tables.sql` | customers, barber_haircut_notes, commission_tiers, transactions(+items), cash_reconciliations, audit_logs, customer_ratings, sop_inspections |
| `..._000400_finance_assets_tables.sql` | chart_of_accounts, journal_entries(+items), assets + fungsi penyusutan |
| `..._000500_indexes.sql` | ~30 indeks parsial untuk dashboard/POS/RLS |
| `..._000600_functions_and_triggers.sql` | Helper RLS, `handle_new_user`, audit append-only, PIN hash/set/verify |
| `..._000700_rls_policies.sql` | Aktifkan RLS di semua tabel + ~80 policy |
| `..._000800_storage_buckets.sql` | 3 bucket privat + policy storage |
| `..._000900_pos_support_and_fraud_controls.sql` | transaction_payments, `promo_code`, `next_invoice_number`, `daily_cash_expected`, `guard_transaction_discount` |
| `..._001000_hrm_attendance_leave_and_selfie.sql` | Kolom offline/geofence tambahan, `haversine_meters`, `guard_attendance_geofence`, leave_requests, policy bucket selfie |
| `..._001100_supply_chain_auto_reorder_rtv_transfers.sql` | `preferred_vendor_id`, RPC nomor dokumen, auto-reorder, menerima PO, efek RTV & transfer, guard transisi |

### 4.2 Enum PostgreSQL

| Enum | Nilai |
|---|---|
| `public.user_role` | `SUPER_ADMIN`, `AREA_MANAGER`, `BRANCH_MANAGER`, `CASHIER`, `BARBER` |
| `public.transfer_status` | `PENDING`, `APPROVED`, `SHIPPED`, `RECEIVED`, `REJECTED` |
| `public.transaction_status` | `COMPLETED`, `VOID`, `REFUNDED` |
| `public.payment_method` | `CASH`, `QRIS`, `EDC`, `SPLIT` |
| `public.return_reason` | `DEFECTIVE`, `WRONG_ITEM`, `EXPIRED`, `DAMAGED_IN_TRANSIT` |
| `public.return_status` | `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `SHIPPED`, `COMPLETED`, `REJECTED` |

Tabel lain memakai `varchar` + CHECK (mis. `products.type`, `purchase_orders.status`, `assets.condition`).

### 4.3 ERD Text Representation (28 tabel + storage)

```text
auth.users ──< public.users (id = auth.users.id, role, pin_code bcrypt, branch_id)
public.branches ──┬──< public.users.branch_id
                  ├──< public.attendances (user_id, branch_id; offline_id unique)
                  ├──< public.branch_inventory (branch_id + product_id UNIQUE)
                  ├──< public.purchase_orders / purchase_returns / stock_transfers
                  ├──< public.transactions (branch_id, cashier_id → users)
                  │     ├──< public.transaction_items (product_id, barber_id → users)
                  │     ├──< public.transaction_payments (method, amount)   [split tender]
                  │     └──< public.customer_ratings (rating 1–5, escalation_status)
                  ├──< public.cash_reconciliations
                  ├──< public.sop_inspections
                  ├──< public.journal_entries ──< public.journal_items → chart_of_accounts
                  ├──< public.assets
                  └──< public.audit_logs (append-only via trigger)
public.product_categories ──< public.products (type SERVICE/RETAIL/CONSUMABLE)
public.products ──< public.branch_inventory / purchase_order_items /
                   purchase_return_items / stock_transfer_items / transaction_items
public.vendors ──< public.purchase_orders.vendor_id, public.purchase_returns.vendor_id
public.purchase_orders ──< public.purchase_order_items / purchase_returns
public.purchase_returns ──< public.purchase_return_items
public.stock_transfers ──< public.stock_transfer_items (source ≠ target, CHECK)
public.customers ──< public.barber_haircut_notes (customer_id, barber_id → users)
public.users ──< public.commission_tiers (role) ── (referensi komisi berjenjang)
public.users ──< public.leave_requests (user_id, branch_id; offline_id unique)
Storage: attendance-selfies · barber-portfolio · rtv-evidence (privat)
```

### 4.4 Tabel Inti — Kolom Kunci, PK & FK

| Tabel | PK | Kolom penting | FK utama |
|---|---|---|---|
| `branches` | `id uuid` | `code` (unik), `name`, `city`, `address`, `phone`, `latitude/longitude`, `radius_meters` (geofence, default 50), `open_time/close_time`, `is_active` | — |
| `users` | `id` | `role` (enum), `full_name`, `employee_code` (unik parsial), `pin_code` (bcrypt), `pin_failed_attempts`, `pin_locked_until`, `is_active` | `id`→`auth.users`, `branch_id`→`branches` |
| `attendances` | `id` | `offline_id` (unik), `clock_in/out`, lat/lon, `selfie_url`, `accuracy_meters`, `distance_meters`, `is_within_radius`, `clock_out_*`, `status` (di-set trigger `OUT_OF_RANGE` bila di luar radius), `note` | `user_id`→`users`, `branch_id`→`branches` |
| `product_categories` | `id` | `name` (unik), `description` | — |
| `products` | `id` | `sku` (unik), `barcode`, `type` (CHECK), `cost_price`, `retail_price`, `commission_rate`, `duration_minutes`, `preferred_vendor_id` (auto-reorder), `is_active` | `category_id`→`product_categories`, `preferred_vendor_id`→`vendors` |
| `branch_inventory` | `id` | `stock_qty`, `min_stock_alert` (default 5), `max_stock_target` (default 50) | `branch_id`, `product_id` (UNIQUE pair) |
| `vendors` | `id` | `name`, `contact_name`, `phone`, `email`, `is_active` | — |
| `purchase_orders` | `id` | `po_number` (unik), `status` (DRAFT/ORDERED/PARTIALLY_RECEIVED/RECEIVED/CANCELLED), `is_auto_generated`, `total_amount` | `branch_id`, `vendor_id`, `created_by`→`users` |
| `purchase_order_items` | `id` | `quantity` (>0), `unit_cost`, `received_qty` | `purchase_order_id`, `product_id` |
| `purchase_returns` | `id` | `return_number` (unik), `status` (enum return_status), `reason` (enum), `proof_photo_url`, `total_refund_amount`, `debit_note_number`, `notes`, `review_note`, `approved_by/at` | `purchase_order_id`, `branch_id`, `vendor_id` |
| `purchase_return_items` | `id` | `quantity`, `unit_cost`, `total_cost` (diisi trigger `set_purchase_return_item_total`) | `purchase_return_id`, `product_id` |
| `stock_transfers` | `id` | `transfer_number` (unik), `status` (enum), `shipped_at`, `received_at` | `source_branch_id`, `target_branch_id` (CHECK ≠), `requested_by`, `approved_by` |
| `stock_transfer_items` | `id` | `quantity` (>0) | `transfer_id`, `product_id` |
| `customers` | `id` | `phone` (unik), `full_name`, `loyalty_points`, `email`, `notes` | — |
| `barber_haircut_notes` | `id` | `offline_id` (unik), `notes`, `photo_url` | `customer_id`, `barber_id`→`users` |
| `commission_tiers` | `id` | `role`, `min_revenue`, `max_revenue` (NULL = tanpa batas; CHECK max>min), `commission_percentage`, `bonus_amount` | — |
| `transactions` | `id` | `offline_id` (unik — kunci idempoten), `invoice_number` (unik), `subtotal/tax/total/discount/final_amount`, `promo_code`, `payment_method`, `status`, `void_reason`, `approved_by_manager_id`, `is_synced_offline` | `branch_id`, `cashier_id`→`users`, `customer_id`→`customers` |
| `transaction_items` | `id` | `price`, `quantity` (>0), `commission_amount` | `transaction_id`, `product_id`, `barber_id` |
| `transaction_payments` | `id` | `method` (enum), `amount` (>0), `reference_no` | `transaction_id` |
| `cash_reconciliations` | `id` | `opening_amount`, `system_expected_amount`, `actual_physical_amount`, `discrepancy_amount`, `shift_date` | `branch_id`, `cashier_id` |
| `audit_logs` | `id` | `action`, `entity_name`, `entity_id`, `details jsonb`, `ip_address`; **append-only** (trigger tolak UPDATE/DELETE) | `user_id`, `branch_id` (SET NULL) |
| `customer_ratings` | `id` | `rating` CHECK 1–5, `comment`, `escalation_status` | `transaction_id`, `barber_id` |
| `sop_inspections` | `id` | `is_tools_sanitized`, `is_towels_clean`, `is_floor_clean`, `notes`, `photo_url` | `branch_id`, `inspector_id` |
| `chart_of_accounts` | `id` | `code` (unik), `name`, `type` (CHECK ASSET/LIABILITY/EQUITY/REVENUE/EXPENSE), `parent_code`, `is_active` | — |
| `journal_entries` | `id` | `entry_date`, `description`, `reference`, `source` (MANUAL/POS/PURCHASE/PURCHASE_RETURN/PAYROLL/DEPRECIATION), `total_debit/credit` | `branch_id` |
| `journal_items` | `id` | `debit`, `credit` (CHECK tidak boleh keduanya >0) | `journal_entry_id`, `account_id`→`chart_of_accounts` |
| `assets` | `id` | `asset_code` (unik), `category`, `purchase_date`, `purchase_cost`, `salvage_value`, `useful_life_months`, `accumulated_depreciation`, `last_depreciation_at`, `next_maintenance_date`, `maintenance_interval_days`, `condition` (GOOD/NEEDS_SERVICE/BROKEN/DISPOSED), CHECK `salvage ≤ cost` | `branch_id` |
| `leave_requests` | `id` | `offline_id` (unik), tipe cuti/tukar shift, tanggal, alasan, `status` | `user_id`, `branch_id` |

> **Catatan jujur**: outline menyebut "33+ tabel". Migrasi aktual di repo ini mendefinisikan **28 tabel** `public.*` + 3 storage bucket. Angka 33+ tidak ada di kode; jangan mengutipnya tanpa verifikasi ulang.

### 4.5 Storage Buckets (Supabase)

| Bucket | Public | Limit | Policy inti |
|---|---|---|---|
| `attendance-selfies` | priv | 5 MB, JPEG | insert/delete/read **own** (path `<auth.uid>/...`); read branch untuk manajer |
| `barber-portfolio` | priv | 5 MB, JPEG | insert/delete own; read oleh staf terautentikasi |
| `rtv-evidence` | priv | 5 MB, JPEG | insert staf (path `<auth.uid>/...`); read manajer; delete terbatas |

### 4.6 Fungsi RPC & Trigger Database

**Fungsi aplikasi (dipanggil dari TS):**

| Fungsi SQL | Dipakai oleh | Kegunaan |
|---|---|---|
| `set_user_pin(user_id, pin)` / `verify_pin(identifier, pin)` | Server setup / `authorizeManagerPinAction` | Hash bcrypt PIN 6 digit; verifikasi by email/HP/employee_code; akun terkunci (`pin_locked_until`) |
| `log_audit(user_id, branch_id, action, entity_name, entity_id, details)` | Server actions | Menulis `audit_logs` |
| `next_invoice_number(branch_id)` | `pushTransaction` | Nomor invoice harian per cabang `INV-<kode>-<tanggal>-<seq>` |
| `daily_cash_expected(branch_id, shift_date)` | `fetchExpectedCashAction` | Total kas CASH yang diharapkan sistem untuk rekonsiliasi |
| `next_po_number` / `next_rtv_number` / `next_debit_note_number` / `next_transfer_number` | Supply chain actions | Nomor dokumen |
| `reorder_candidates(branch_id)` / `create_auto_reorder_drafts` / `generate_auto_reorder_pos` | Auto-reorder | Deteksi stok menipis → draft PO per vendor |
| `create_purchase_order` / `issue_purchase_order` / `receive_purchase_order(p_receipts jsonb)` / `returnable_po_lines` | PO actions | Lifecycle PO + mutasi stok saat diterima |
| `create_purchase_return` / `create_stock_transfer` | RTV/Transfer actions | Pembuatan dokumen + guard transisi |
| `haversine_meters(lat1, lon1, lat2, lon2)` | Trigger geofence | Perhitungan jarak di DB (otoritatif) |
| `asset_monthly_depreciation(asset_id)` / `asset_book_value(asset_id)` | Modul aset | Penyusutan garis lurus & nilai buku |

**Trigger penting:**

| Trigger | Fungsi | Efek |
|---|---|---|
| `on_auth_user_created` | `handle_new_user()` | Salin metadata Auth (full_name, role, branch_id, employee_code) → `public.users` |
| `trg_guard_attendance_geofence` | `guard_attendance_geofence()` | Hitung ulang jarak dari koordinat cabang; set `is_within_radius`; paksa `status=OUT_OF_RANGE` bila di luar radius; verifikasi clock-out bila koordinat dikirim |
| `trg_guard_transaction_discount` | `guard_transaction_discount()` | Backstop diskon manual: > 10% & tanpa `promo_code` & approver bukan manager → tolak |
| `trg_branch_inventory_auto_reorder` | `trigger_auto_reorder_on_low_stock()` | Saat stok ≤ `min_stock_alert` → picu auto-reorder |
| `trg_transaction_items_stock` | `apply_sale_stock_movement()` | Penjualan POS mengurangi `branch_inventory` |
| `trg_apply_purchase_return_effects` | `apply_purchase_return_effects()` | Setelah RTV APPROVED: potong stok, terbitkan nota debet, posting jurnal (DR 2-1000; CR 1-1300/1-1310) |
| `trg_guard_purchase_return_transition` | `guard_purchase_return_transition()` | Validasi urutan status RTV |
| `trg_apply_stock_transfer_effects` / `trg_guard_stock_transfer_transition` | Transfer | Mutasi stok source/target saat diterima; validasi status |
| `trg_purchase_return_items_total(_cost)` | Sync total retur | Isi `total_cost`/`total_refund_amount` |
| `trg_guard_user_update` | `guard_user_update()` | Proteksi perubahan role/branch tidak sah |
| `trg_audit_logs_append_only` | `prevent_audit_mutation()` | Audit log hanya boleh INSERT |
| `trg_*_updated_at` | `set_updated_at()` | Auto `updated_at` (branches, users, assets) |

### 4.7 Row Level Security (Ringkas)

RLS aktif di **semua** tabel `public.*`. Pola dominan (dari `..._000700_rls_policies.sql` + migrasi POS/HRM/supply-chain):

| Kelompok tabel | Pola policy |
|---|---|
| `branches` | SELECT publik terautentikasi; INSERT/UPDATE/DELETE hanya `SUPER_ADMIN` |
| `users` | SELECT diri + yang dikelola (`can_read_user_branch`); UPDATE diri/managed (trigger batasi perubahan role); INSERT/DELETE `SUPER_ADMIN` |
| `attendances` | SELECT (manajer cabang/area/super); INSERT sendiri; UPDATE (koreksi manajer); DELETE super admin; trigger geofence di atas semua tulis |
| Katalog (`products`, `product_categories`) | SELECT publik terautentikasi; tulis manajer tier |
| `branch_inventory` | SELECT sesuai cabang yang bisa diakses; tulis manajer tier cabang |
| Supply-chain (PO/RTV/Transfer + items) | SELECT/INSERT manajer tier (AREA_MANAGER+ / BRANCH_MANAGER sesuai cabang); UPDATE sesuai transisi; DELETE super admin |
| `transactions` + items + payments | SELECT `can_read_transaction` (cabang yang berwenang); INSERT `can_operate_transaction`; UPDATE (void/refund) `can_manage_transaction` + guard diskon SQL |
| `cash_reconciliations` | SELECT cabang; INSERT staf cabang; UPDATE manajer |
| `audit_logs` | SELECT manajer+; INSERT service-role/staff; trigger append-only |
| Keuangan (`chart_of_accounts`, `journal_*`) | SELECT manajer tier; tulis super admin / lewat trigger otomatis |
| `customer_ratings` | SELECT staf; INSERT staf (post-transaction); UPDATE manajer (respons/escalation) |
| `sop_inspections` | SELECT staf; tulis manajer tier |
| `assets` | SELECT staf; tulis manajer; DELETE super admin |
| `leave_requests` | SELECT (self + manajer cabang); INSERT own; UPDATE manajer; DELETE super admin |

Fungsi SQL penentu: `auth_role()`, `auth_branch_id()`, `is_super_admin()`, `is_area_manager()`, `is_branch_manager()`, `is_manager_tier()`, `can_read_branch/operate_branch/manage_branch()`, `can_read/operate/manage_transaction()`.

### 4.8 Skema Dexie (IndexedDB) — `BarberXLocalDB`

File: `lib/pos/dexie/db.ts`. Versi 1 → 2 (upgrade in-place):

| Tabel (v2) | Primary key | Index | Isi |
|---|---|---|---|
| `products` | `id` | `sku`, `categoryId`, `type` | Katalog POS lokal (mirror Supabase + demo seed) |
| `categories` | `id` | `name` | Kategori katalog |
| `offlineTransactions` | `offlineGuid` | `synced` (0/1), `branchId`, `createdAt`, `status` | Antrean penjualan offline (idempoten) |
| `syncState` | `key` | — | `catalog_seeded`, `catalog_synced_at`, `catalog_branch_id` |
| `attendanceEvents` | `offlineGuid` | `synced`, `userId`, `branchId`, `createdAt`, `kind` | Event clock-in/out + selfie dataUrl |
| `leaveRequests` | `offlineGuid` | `status`, `userId`, `createdAt`, `synced` | Pengajuan cuti/tukar shift |
| `haircutNotes` | `offlineGuid` | `synced`, `barberId`, `createdAt`, `customerPhone` | Catatan + foto hasil pangkas |

Strategi caching: katalog di-refresh bila stale (TTL 15 menit) / ganti cabang / `forceCatalog`; antrean disimpan permanen sampai `synced=1` (logout **tidak** menghapus IndexedDB).

### 4.9 TypeScript Types Utama (`lib/**/types.ts`)

| Domain | File | Tipe kunci |
|---|---|---|
| Workspace | `lib/types/workspace.ts` | `WorkspaceUser`, `WorkspaceBranch` (termasuk `latitude/longitude/radiusMeters` geofence), `DataSource = "supabase" \| "demo"` |
| Auth | `lib/auth/rbac.ts` | `UserRole`, `MenuModule`, `PermissionMatrix`, `ActionPermissionMatrix` |
| POS | `lib/pos/types.ts` | `PosProduct`, `PosCategory`, `CartLine`, `CartTotals`, `PaymentSplit`, `PromoRule`, `LocalTransaction` (offlineGuid, synced 0\|1, payments[], status), `ManagerAuthorization`, `SyncOutcome` |
| HRM | `lib/hrm/types.ts` | `LocalAttendanceEvent`, `AttendanceShift`, `LocalLeaveRequest`, `LocalHaircutNote`, `CommissionTier`, `BarberMonthlySummary`, `ClockCapturePayload` |
| Finance | `lib/finance/types.ts` | `CoAItem`, `JournalEntry/JournalLine`, `ProfitLossReport`, `BalanceSheetReport`, `CashFlowReport`, `OpExReport` |
| Supply chain | `lib/supply-chain/types.ts` | `PurchaseOrder(Line)`, `PurchaseReturn(Line)`, `StockTransfer(Line)`, `InventoryLine`, `ReorderCandidate`, `JournalPreview` |
| CRM | `lib/crm/types.ts` | `Customer`, `LoyaltyTransaction`, `MembershipPackage/Subscription`, `HappyHourPromo`, `POSDiscountResult` |
| QC | `lib/quality-control/types.ts` | `ServiceReview`, `EscalationAlert`, `SOPInspection`, `BarberRatingSummary` |
| Aset | `lib/assets/types.ts` | `Asset`, `DepreciationSchedule/Line`, `MaintenanceRecord` |
| PIN | `lib/pin-policy/types.ts` | `PinRoleLevel`, `SensitiveActionGroup`, `PinPolicyConfig`, `PinAuditLogEntry` |

---

## 5. Manajemen Role & Hak Akses (RBAC)

### 5.1 Daftar Role

| Role | Label (`ROLE_LABELS`) | Home (`ROLE_HOME`) |
|---|---|---|
| `SUPER_ADMIN` | Super Admin / Owner | `/erp-barber/dashboard` |
| `AREA_MANAGER` | Area Manager | `/erp-barber/dashboard` |
| ``BRANCH_MANAGER`` | Branch Manager | `/erp-barber/dashboard` |
| `CASHIER` | Kasir | `/erp-barber/pos` |
| `BARBER` | Barber / Stylist | `/erp-barber/barber` |

Role disimpan di `public.users.role` (enum) + `app_metadata.role` (hanya bisa ditulis dengan service-role → tepercaya untuk middleware).

### 5.2 Matriks Izin Menu (`DEFAULT_PERMISSIONS`, 12 modul)

| Modul (label) | SUPER_ADMIN | AREA_MANAGER | BRANCH_MANAGER | CASHIER | BARBER |
|---|:-:|:-:|:-:|:-:|:-:|
| dashboard (Dashboard BI) | ✅ | ✅ | ✅ | ❌ | ❌ |
| pos (POS Kasir) | ✅ | ✅ | ✅ | ✅ | ❌ |
| supply_chain (Stok & Purchasing) | ✅ | ✅ | ✅ | ❌ | ❌ |
| inventory (Stok & Inventaris) | ✅ | ✅ | ✅ | ✅ | ❌ |
| hrm (Karyawan & Payroll) | ✅ | ✅ | ✅ | ❌ | ❌ |
| barber_portal (Barber Portal) | ✅ | ❌ | ✅ | ❌ | ✅ |
| finance (Keuangan) | ✅ | ✅ | ❌ | ❌ | ❌ |
| assets (Aset) | ✅ | ✅ | ❌ | ❌ | ❌ |
| crm (CRM & Membership) | ✅ | ✅ | ✅ | ✅ | ❌ |
| quality_control (QA & Rating) | ✅ | ✅ | ✅ | ❌ | ❌ |
| reports (Laporan Executive) | ✅ | ✅ | ❌ | ❌ | ❌ |
| settings (Pengaturan) | ✅ | ✅ | ✅ | ❌ | ❌ |

Matriks ini **dinamis** — bisa diganti runtime via `useWorkspace().setPermissionMatrix` / custom roles (state klien; keputusan server tetap pada RLS + `ROUTE_ACCESS`).

### 5.3 Matriks Akses Rute (`ROUTE_ACCESS` — dijaga middleware)

| Prefix rute | SUPER_ADMIN | AREA_MANAGER | BRANCH_MANAGER | CASHIER | BARBER |
|---|:-:|:-:|:-:|:-:|:-:|
| `/erp-barber/pos` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `/erp-barber/purchasing` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/inventory` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `/erp-barber/attendance` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/payroll` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/employees` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/barber` | ✅ | ❌ | ✅ | ❌ | ✅ |
| `/erp-barber/finance` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/assets` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/crm` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `/erp-barber/qc` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `/erp-barber/settings` | ✅ | ❌ | ✅ | ❌ | ❌ |
| `/erp-barber/branches` | ✅ | ❌ | ✅ | ❌ | ❌ |
| `/erp-barber/users` | ✅ | ❌ | ❌ | ❌ | ❌ |
| `/erp-barber/executive` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `/erp-barber/dashboard` & path lain | ✅ | ✅ | ✅ | ✅ | ✅ |

Rule matching: **longest prefix**; path tanpa rule = semua staf terautentikasi. Gagal akses → redirect `/forbidden?path=...`. Sidebar menyembunyikan menu yang `canAccessModule()` tolak.

### 5.4 Aksi Granular & PIN Gate (`DEFAULT_ACTION_PERMISSIONS`)

Hirarki PIN (`lib/pin-policy/types.ts`): `SUPER_ADMIN(5) > AREA_MANAGER(4) > BRANCH_MANAGER(3) > CASHIER(2) > BARBER(1)`. Default semua aksi sensitif aktif dengan minimum role `BRANCH_MANAGER` (config di `localStorage` key `barberx_pin_policy`; audit log `barberx_pin_audit_log`, maks 500 entri).

| Contoh action ID | Default min role PIN | SUPER_ADMIN | AREA_MANAGER | BRANCH_MANAGER | CASHIER | BARBER |
|---|---|:-:|:-:|:-:|:-:|:-:|
| `pos_void`, `pos_refund`, `pos_discount_override` | BRANCH_MANAGER | bypass | bypass | ✅ | ❌ | ❌ |
| `pos_cash_drawer` | BRANCH_MANAGER | bypass | bypass | ✅ | ✅ | ❌ |
| `stock_opname_adjust`, `stock_transfer_approve`, `stock_return_vendor` | BRANCH_MANAGER | bypass | bypass | ✅ | ❌ | ❌ |
| `inventory_view` | BRANCH_MANAGER | bypass | bypass | ✅ | ✅ | ❌ |
| `inventory_add/edit/delete` (PIN supervisor) | BRANCH_MANAGER | bypass | bypass | ✅ | ❌ | ❌ |
| `hrm_attendance_override`, `hrm_payroll_approve`, `hrm_leave_approve` | BRANCH_MANAGER | bypass | bypass | ✅ | ❌ | ❌ |
| `hrm_view` | BRANCH_MANAGER | bypass | bypass | ✅ | ✅ | ❌ |
| `hrm_add/edit/delete` | BRANCH_MANAGER | bypass | bypass | ✅ | ❌ | ❌ |
| `finance_journal_manual`, `finance_export_report`, `settings_user_branch_mgmt` | BRANCH_MANAGER | bypass | bypass | ✅ | ❌ | ❌ |

`PROTECTED_ROLES = {SUPER_ADMIN, BRANCH_MANAGER}` — role ini tidak boleh dihapus. `MANAGER_ROLES = SUPER_ADMIN, AREA_MANAGER, BRANCH_MANAGER` — satu-satunya yang boleh meng-otorisasi void/refund/diskon override.

### 5.5 Pertahanan Berlapis (ringkas)

1. **Edge middleware** — stealth 404, auth, RBAC rute.
2. **Server Actions** — session check + service-role hanya di server (PIN verify, audit, rekonsiliasi, supply-chain).
3. **Row Level Security** — isolasi cabang di setiap tabel.
4. **Trigger SQL** — geofence dihitung ulang DB; guard diskon manual; guard transisi dokumen; audit append-only; stok hanya bergerak via trigger.
5. **PIN manager** — bcrypt di `users.pin_code`, gagal percobaan dikunci (`pin_failed_attempts` / `pin_locked_until`).

---

## 6. Konfigurasi, PWA & Alur Deploy

### 6.1 Environment Variables (`.env.example`)

| Variabel | Wajib? | Kegunaan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Untuk mode live | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Untuk mode live | Key publik (RLS aktif) |
| `SUPABASE_SERVICE_ROLE_KEY` | PIN login, audit, rekonsiliasi, job | **Server only** — jangan pernah `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Email link Auth | Default `http://localhost:3000` |
| `NEXT_PUBLIC_QRIS_MERCHANT_ID/PAN/NAME/CITY/MCC` | Opsional | QRIS dinamis; kosong = QR pratinjau struktural (UI menandai) |

**Demo mode**: dua var Supabase utama kosong → `isSupabaseConfigured()===false` → fixture lokal, semua fitur bisa dijelajahi, build tetap lulus.

### 6.2 Service Worker (`public/sw.js`)

- Cache `barberx-shell-v2` berisi app shell (`/pos` lama, `/offline`, `/company-profile`, ikon — daftar historis di file).
- Strategi: navigasi network-first dengan fallback cache; chunk statis Next.js cache-first (immutable).
- **Sengaja tidak** menyertakan layar supply-chain (mutasi dokumen harus online).
- `sync` event tag `barberx-sync` → pesan klien `{type:"BARBERX_SYNC"}` → `useSyncTrigger` flush antrean Dexie.
- `clearShellCaches()` dipanggil saat logout; antrean IndexedDB tidak disentuh.

### 6.3 Setup Supabase (ringkas, dari `supabase/README.md` + `seed.sql`)

1. Buat project Supabase → salin URL & key ke `.env.local`.
2. Jalankan migrasi `supabase/migrations/*` berurutan (SQL editor atau CLI).
3. Jalankan `supabase/seed.sql` (idempoten).
4. Buat akun staff via Dashboard Auth (metadata: `full_name`, `role`, `branch_id`, `employee_code`, `phone`) — trigger `on_auth_user_created` mengisi `public.users`.
5. Set PIN: `select public.set_user_pin((select id from auth.users where email='...'), '246810');`
6. Login di `/erp-barber` (tab email/password atau PIN 6 digit).

### 6.4 npm Scripts

| Script | Perintah |
|---|---|
| `dev` | `next dev` |
| `build` | `next build` |
| `start` | `next start` |
| `lint` | `next lint` |

---

## 7. Verifikasi & Auto-Push

Ketentuan proyek (CLAUDE.md): **tidak boleh ada build/type error sebelum commit**. Urutan verifikasi:

```bash
npx tsc --noEmit     # TypeScript strict — harus 0 error
npm run lint         # ESLint — harus bersih
npm run build        # Production build — harus sukses (semua halaman terkompilasi)
git add .
git commit -m "docs: generate comprehensive technical and API documentation for BarberX ERP"
git push origin master
```

> Branch default repo ini adalah **`master`** (bukan `main`).

### Checklist verifikasi dokumen ini

- [x] Seluruh path di Section 2–4 dicek ada di filesystem (`app/`, `lib/`, `supabase/migrations/`).
- [x] Tidak ada endpoint `/api/pos/checkout` atau sejenisnya yang diklaim — dokumentasi mengikuti pola nyata (Server Actions + PostgREST + RPC).
- [x] Daftar tabel dihitung dari DDL migrasi aktual (28 tabel), bukan angka PRD.
- [x] Matriks RBAC disalin literal dari `lib/auth/rbac.ts` (`DEFAULT_PERMISSIONS`, `ROUTE_ACCESS`, `DEFAULT_ACTION_PERMISSIONS`).
- [x] Nama fungsi disalin dari signature kode (pricing, sync, geo, auto-journal, supply-chain rules, server actions).
- [x] `npx tsc --noEmit && npm run build` dijalankan sebelum commit (tidak ada perubahan kode aplikasi — dokumen ini murni Markdown).

### Batasan & asumsi yang harus diketahui

1. **State klien vs server**: permission matrix dinamis & PIN policy disimpan di `localStorage`/state klien untuk UX; otoritas sebenarnya tetap pada RLS + trigger + service-role check.
2. **Mode demo**: tanpa env Supabase, data adalah fixture — jangan dipakai sebagai basis keputusan bisnis nyata.
3. **Thermal printing**: dua jalur (dialog OS & WebUSB ESC/POS); tidak ada integrasi WhatsApp API untuk e-receipt (disebut juga di `docs/GAP_ANALYSIS_REPORT.md`).
4. **QRIS**: payload generator lengkap (EMVCo), tetapi memerlukan NMID/PAN dari bank/PJSP agar bisa dipindai.
5. **Dokumen lain** (PRD/TRD/gap analysis) ada di `docs/` dan dapat berbeda tahap kesiapan dari kondisi kode — selalu verifikasi ke source saat ragu.

---

*Dokumen dihasilkan dengan memindai langsung source code BarberX ERP (commit terakhir: fix mobile chart `47e0371`).*

