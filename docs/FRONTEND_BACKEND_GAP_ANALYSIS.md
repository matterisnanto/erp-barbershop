# Full Frontend & Backend Gap Analysis — BarberX ERP

> **Tanggal Audit**: 29 September 2026
> **PRD Versi**: 4.0 Final | **TRD Versi**: 4.0 Final
> **Metodologi**: Pemindaian 130+ source files, pencocokan fitur terhadap PRD §3 (12 Modul) & TRD §1–§4
> **Auditor**: Cline AI Coding Agent

---

## 1. Ringkasan Eksekutif

| Metrik | Nilai |
|--------|:-----:|
| **Estimasi Kesiapan Frontend** | **~65%** |
| **Estimasi Kesiapan Backend Logic (In-Memory/Client)** | **~50%** |
| **Estimasi Kesiapan Backend Integration (Supabase)** | **~30%** |
| **Total Source Files** | ~130+ |
| **Page Components** | 20 |
| **Client Components** | 40+ |
| **Server Actions Files** | 4 |
| **Lib Modules** | 45+ |
| **Supabase Migrations** | 12 + 1 seed |
| **Demo Data Files** | 10 |
| **Estimated Total Lines** | ~18,000+ |

### Status Kesiapan Per Kategori

| Kategori | Modul | % dari Total |
|----------|:-----:|:------------:|
| ✅ **COMPLETE** — UI + Logic + Backend Integration | POS, Auth/RBAC, Supply Chain, HRM Attendance | 33% |
| 🟡 **FUNCTIONAL** — UI + Logic, Demo Fallback | Company Profile, Barber Portal, Settings | 17% |
| 🟠 **UI MOCK ONLY** — UI penuh, data statis, tanpa server actions | Finance, CRM, QC, Assets, BI | 33% |
| 🔴 **MISSING** — Komponen/fitur belum ada | WhatsApp API, Thermal Print, Real Reservation, TanStack Query, Zustand | 17% |

---

## 2. Status Detail Per Modul

### 2.1 ✅ POS Kasir Offline-First — **COMPLETE**

| Aspek | Status | Keterangan |
|-------|:------:|------------|
| Fast Cashier Grid + Category Filter + Barber Picker | ✅ | `pos/product-grid.tsx`, `pos/cart-panel.tsx` |
| Pricing Engine (PPN 11% + Manual Discount Limit) | ✅ | `lib/pos/pricing.ts` — 242 baris |
| Promo Engine (Happy Hour / Time-based) | ✅ | `lib/pos/promo.ts` — 100 baris |
| Multi-Payment (Cash, QRIS, EDC, Split) | ✅ | `pos/checkout-dialog.tsx` |
| Dexie.js IndexedDB (7 tables, v2 schema) | ✅ | `lib/pos/dexie/db.ts`, `repository.ts` |
| Sync Engine (Idempotent via `offline_id`) | ✅ | `lib/pos/sync.ts` — 448 baris |
| Service Worker + Background Sync | ✅ | `lib/pwa/background-sync.ts`, `cache.ts` |
| Void/Refund + PIN Manager Auth | ✅ | `pos/void-refund-dialog.tsx` + server action |
| Cash Reconciliation / Drawer Handover | ✅ | `pos/cash-reconciliation-dialog.tsx` |
| Transaction History | ✅ | `pos/transaction-history.tsx` |
| Receipt Template (E-Receipt) | ⚠️ | Ada, tanpa WhatsApp API delivery |
| Thermal Printing (Bluetooth) | ❌ | Belum ada |
| Membership Auto-Deduction at POS | ❌ | Logic di `lib/crm/rules.ts`, belum terintegrasi |

**Backend Logic:** `computeCartTotals()`, `lineCommission()`, `resolveBestPromo()`, `validateSplits()`, `computeReconciliation()`, `requiresManagerAuthorization()`, full sync engine.

### 2.2 ✅ Auth, RBAC & Supervisor PIN — **COMPLETE**

| Aspek | Status | Keterangan |
|-------|:------:|------------|
| 5 Roles + 12 Menu Modules + Permission Matrix | ✅ | `lib/auth/rbac.ts` — 336 baris |
| Action Permission Matrix (28 CUD gates) | ✅ | `ACTION_CATEGORIES`, `hasActionPermission()` |
| Dynamic Custom Roles | ✅ | Runtime custom role support |
| Supervisor PIN Modal (6-digit) | ✅ | `components/ui/supervisor-pin-modal.tsx` |
| Server-Side Session Context | ✅ | `lib/auth/session.ts` |
| Route Middleware Protection | ✅ | `lib/supabase/middleware.ts` |

**Backend Logic:** `hasModulePermission()`, `hasActionPermission()`, `isProtectedRole()`, `resolveRolePermissions()`, server-side PIN verify via Supabase RPC.

### 2.3 ✅ Supply Chain (PO, RTV, Stock Transfer) — **COMPLETE**

| Aspek | Status | Keterangan |
|-------|:------:|------------|
| Purchasing Console + Auto-Reorder RPC | ✅ | Full pipeline |
| PO/RTV/Transfer Pipeline + Status Flow | ✅ | Complete |
| Journal Preview (RTV double-entry) | ✅ | `lib/supply-chain/journal.ts` |
| Server Actions (1353 baris) | ✅ | 12 RPC calls |
| Business Rules | ✅ | `lib/supply-chain/rules.ts` — 350 baris |

### 2.4 ✅ Absensi GPS Geofencing + Selfie — **COMPLETE**

| Aspek | Status | Keterangan |
|-------|:------:|------------|
| GPS Geofencing + Selfie + Compression | ✅ | `lib/hrm/geo.ts`, `selfie.ts` |
| IndexedDB Queue + Supabase Sync | ✅ | `lib/hrm/repository.ts`, `sync.ts`, `storage.ts` |
| Commission Tracker (Tier Progress) | ✅ | `lib/hrm/commission.ts` |
| Team Attendance + Haircut Notes + Leave | ✅ | Full barber portal |

### 2.5 🟡 Company Profile & Landing — **FUNCTIONAL/DEMO**

| Aspek | Status | Keterangan |
|-------|:------:|------------|
| Glassmorphism UI + Dark/Light Toggle | ✅ | `company-landing.tsx` |
| Katalog Layanan | ⚠️ | Dari `mock-data.ts` |
| Google Maps + Real Reservation | ❌ | PRD §3.1 |

### 2.6 🟡 Settings — Users & RBAC — **FUNCTIONAL/DEMO**

User/Branch CRUD + Permission Matrix Editor: React state only, belum Supabase. Branch Switcher ✅.

### 2.7 🟡 Barber Portal — **FUNCTIONAL (Offline-First)**

Commission Tracker + Haircut Notes + Leave Request: Offline-first via Dexie.js. Server-side commission summary via `fetchBarberMonthAction()` with local fallback.

### 2.8 🟠 Inventory — **UI MOCK ONLY**

Inventory page ada via Supply Chain. **MISSING:** Stock Opname form, Product CRUD form, Category Management UI.

### 2.9 🟠 Employees / HRM — **PARTIAL**

Employee List dari `mock-data.ts`. **MISSING:** Employee form dialog, payroll period management, slip gaji generator, commission scheme config.

### 2.10 🟠 Keuangan & Akuntansi — **UI MOCK ONLY**

| Aspek | Status | Keterangan |
|-------|:------:|------------|
| CoA Panel (read-only) | ⚠️ | Dari `DEMO_COA` |
| Journal Panel | ⚠️ | Dari `DEMO_JOURNALS` |
| Manual Journal Form | ⚠️ | UI form ada, **server action belum ada** |
| Financial Reports (P&L, Neraca, CF, OpEx) | ⚠️ | Dari demo data |
| Auto-Journal (POS/PO/Payroll/Asset) | ❌ | Type system ada, posting logic belum |
| CoA CRUD | ❌ | Tidak ada form |

**Ada:** `computeNetIncome()`, `groupCoAByType()`, `filterActiveAccounts()`, `buildReturnJournalPreview()`. **Belum:** Auto-journal posting, manual journal save, period-end closing.

### 2.11 🟠 CRM, Membership & WhatsApp — **UI MOCK ONLY**

Customer Panel + Form Dialog + Membership + Purchase Dialog: UI lengkap, demo data. Rules complete (`computeTier()`, `pointsFromSpend()`, `deductMembershipSession()`, `isHappyHourActive()`). **MISSING:** Supabase server actions, WhatsApp automation, promo CRUD.

### 2.12 🟠 Quality Control & SOP — **UI MOCK ONLY**

Review + SOP + Escalation panels dari demo data. Manager Response Dialog + PIN auth ✅. Rules complete (`aggregateBarberRatings()`, `inspectionPassRate()`). **MISSING:** Supabase server actions, customer rating form, SOP inspection submission form.

### 2.13 🟠 Manajemen Aset — **UI MOCK ONLY**

Asset Register + Form Dialog: UI lengkap, demo data. Depreciation rules complete (`calcMonthlyDepreciation()`, schedule generator). **MISSING:** Supabase server actions, auto-journal depreciation posting.

### 2.14 🟠 Executive BI Analytics — **UI MOCK ONLY**

KPI Cards + Heatmap + Leaderboard + Revenue Charts: Semua hardcoded. **MISSING:** Supabase aggregation queries, realtime subscriptions.

---

## 3. Analisis Kesenjangan Kritis

### 3.1 Tech Stack vs Implementasi

| Komponen | TRD Spec | Status | Gap |
|----------|----------|:------:|-----|
| Next.js 14+ (App Router, TS Strict) | Required | ✅ | — |
| Tailwind CSS + Shadcn UI | Required | ✅ | — |
| Framer Motion | Required | ✅ | — |
| Dexie.js (IndexedDB) | Required | ✅ | — |
| Supabase (PostgreSQL, Auth, RLS) | Required | ✅ config+client ready | Backend integration parsial |
| TanStack Query (React Query) | Required | ❌ **NOT USED** | 🔴 Critical |
| Zustand | Required | ❌ **NOT USED** | 🔴 Critical |
| Recharts | Required | ✅ | BI Dashboard |
| Lucide React | Required | ✅ | — |

### 3.2 Data Source Analysis

| Modul | Data Source | Server Action? | DB Tables Ready? |
|-------|------------|:--------------:|:----------------:|
| POS | Dexie.js → Supabase sync | ✅ | ✅ |
| Auth/RBAC | Supabase Auth + DB | ✅ | ✅ |
| Supply Chain | Server Actions → Supabase RPC | ✅ (12 actions) | ✅ |
| HRM Attendance | Dexie.js → Supabase sync | ✅ | ✅ |
| Finance | **DEMO DATA** | ❌ | ✅ schema ready |
| CRM | **DEMO DATA** | ❌ | ❌ schema missing |
| QC | **DEMO DATA** | ❌ | ✅ schema ready |
| Assets | **DEMO DATA** | ❌ | ❌ schema missing |
| BI | **HARDCODED** | ❌ | N/A (aggregate) |
| Settings | React state | ❌ | ✅ schema ready |

---

## 4. Checklist Action Plan (Prioritas)

### 🔴 P0: Critical Infrastructure (Estimasi: 5 hari)

| # | Task | Modul | Estimasi |
|---|------|-------|----------|
| 1 | **Install & configure TanStack Query** — Setup `QueryClientProvider`, migrate data fetching dari `useState` ke `useQuery`/`useMutation` | Infrastructure | 2 hari |
| 2 | **Install & configure Zustand** — Buat stores untuk global state (workspace, cart, user session) | Infrastructure | 1 hari |
| 3 | **Buang `lib/mock-data.ts`** — Ganti dengan Supabase queries atau demo data terstruktur per-modul | Infrastructure | 2 hari |

### 🟠 P1: Server Actions untuk Modul Mock (Estimasi: 12 hari)

| # | Task | Modul | Estimasi |
|---|------|-------|----------|
| 4 | **Finance: Server Actions** — CRUD CoA, manual journal save, fetch live P&L/BS/CF | Finance | 3 hari |
| 5 | **Finance: Auto-Journal Engine** — `postAutoJournal()` untuk POS_SALE, PURCHASE_ORDER, PAYROLL, ASSET_DEPRECIATION | Finance | 2 hari |
| 6 | **CRM: Server Actions** — CRUD customers, memberships, loyalty, promos | CRM | 2 hari |
| 7 | **QC: Server Actions** — Submit ratings, SOP inspections, escalation alerts | QC | 2 hari |
| 8 | **Assets: Server Actions** — CRUD assets, run depreciation, schedule maintenance | Assets | 2 hari |
| 9 | **BI: Supabase Aggregation** — Replace hardcoded KPIs dengan aggregate queries | BI | 1 hari |

### 🟡 P2: Missing Features (Estimasi: 8 hari)

| # | Task | Modul | Estimasi |
|---|------|-------|----------|
| 10 | **Membership Auto-Deduction at POS** — Integrasikan `deductMembershipSession()` ke checkout | POS+CRM | 1 hari |
| 11 | **Inventory CRUD** — Form tambah/edit produk, stock opname | Inventory | 2 hari |
| 12 | **Employee CRUD Form** — Add/edit karyawan, payroll period | HRM | 2 hari |
| 13 | **WhatsApp API Integration** — E-receipt, appointment reminders | POS+CRM | 2 hari |
| 14 | **Google Maps Embed** — Peta cabang di landing page | Company | 1 hari |

### 🟢 P3: Enhancements (Estimasi: 6 hari)

| # | Task | Modul | Estimasi |
|---|------|-------|----------|
| 15 | **Export CSV/PDF** — Laporan keuangan, HRM, inventory | Reports | 2 hari |
| 16 | **Slip Gaji Generator** — PDF print slip gaji bulanan | HRM | 1 hari |
| 17 | **Bluetooth Thermal Printing** — E-receipt thermal print | POS | 2 hari |
| 18 | **Supabase Realtime Subscriptions** — Live dashboard refresh | BI | 1 hari |

---

## 5. Arsitektur & Statistik

```
┌───────────────────────────────────────────────────────────┐
│  PWA Shell (SW + Manifest + Offline Page)                 │
├───────────────────────────────────────────────────────────┤
│  Apple Glassmorphism UI (14+ modules)                     │
│  ├── ✅ POS Terminal (offline-first, Dexie.js)            │
│  ├── ✅ Attendance Console (GPS+Selfie+Dexie)             │
│  ├── ✅ Supply Chain (Server Actions + RPC)               │
│  ├── ✅ Auth/RBAC (5 roles, 12 modules, PIN)              │
│  ├── 🟡 Barber Portal (offline-first)                     │
│  ├── 🟠 Finance (demo data, types+rules complete)         │
│  ├── 🟠 CRM (demo data, types+rules complete)             │
│  ├── 🟠 QC (demo data, types+rules complete)              │
│  ├── 🟠 Assets (demo data, types+rules complete)          │
│  ├── 🟠 BI (hardcoded KPIs)                               │
│  └── 🟠 Inventory, Employees (partial UI)                 │
├───────────────────────────────────────────────────────────┤
│  Logic Layer (lib/) — All 8 modules have types+rules      │
├───────────────────────────────────────────────────────────┤
│  Sync Layer: pos/sync.ts + hrm/sync.ts + bg-sync.ts       │
├───────────────────────────────────────────────────────────┤
│  Backend: Supabase PostgreSQL (26 tables, RLS, RPCs)      │
├───────────────────────────────────────────────────────────┤
│  ⚠️ GAP: TanStack Query & Zustand NOT installed           │
│  ⚠️ GAP: 5 modules still use DEMO data                    │
└───────────────────────────────────────────────────────────┘
```

| Metric | Value |
|--------|-------|
| Total Source Files | ~130+ |
| Page Components | 20 |
| Client Components | 40+ |
| Server Actions Files | 4 (pos, supply-chain, hrm, auth) |
| Lib Modules | 45+ |
| Supabase Migrations | 12 + 1 seed |
| Demo Data Files | 10 |
| Estimated Total Lines | ~18,000+ |

---

## 6. Kesimpulan

### Kekuatan Fondasi
1. **Database schema sangat lengkap** — 26 tabel, RLS, triggers, RPC functions, seed data
2. **POS offline-first production-ready** — Dexie.js + sync engine + background sync + pricing engine
3. **HRM attendance production-ready** — GPS geofencing + selfie + IndexedDB + Supabase sync
4. **Supply chain production-ready** — PO, RTV, Stock Transfer dengan 12 server actions + RPC
5. **RBAC enterprise-grade** — 5 roles, 12 modules, 28 action permissions, custom roles, PIN
6. **Business logic layer kaya** — 8 modul sudah punya `types.ts` + `rules.ts` + `demo.ts`

### Kesenjangan Utama
1. **TanStack Query & Zustand belum dipasang** — TRD requirement
2. **5 modul masih pakai demo data** — Finance, CRM, QC, Assets, BI
3. **Auto-journaling belum jalan** — Type system lengkap, posting logic belum
4. **CRM/Assets belum punya DB schema migration** — TRD define tapi belum di-migrate

### Estimasi Effort Total
- **P0 (Critical Infrastructure)**: ~5 hari
- **P1 (Server Actions)**: ~12 hari
- **P2 (Missing Features)**: ~8 hari
- **P3 (Enhancements)**: ~6 hari
- **Total**: **~31 hari** (~7-8 minggu, 1 developer full-time)

