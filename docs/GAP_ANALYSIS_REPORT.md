# Gap Analysis Report — BarberX ERP

> **Tanggal Audit**: 26 September 2026
> **PRD Versi**: 4.0 Final | **TRD Versi**: 4.0 Final
> **Metodologi**: Pemindaian 110+ source files, pencocokan fitur terhadap PRD §3 (12 Modul) & TRD §2–§3

---

## 1. Ringkasan Eksekutif

| Kategori | Jumlah | % |
|----------|:------:|:-:|
| ✅ COMPLETED — UI + logika + backend integrasi | 3 | 16% |
| 🟡 FUNCTIONAL/DEMO — Arsitektur backend ada, fallback demo | 4 | 21% |
| 🟠 UI ONLY/MOCK — UI penuh, data simulasi, belum Supabase | 10 | 53% |
| 🔴 MISSING — Fitur PRD/TRD belum ada kode | 1 | 5% |
| ⬜ STUB — Halaman minimal | 1 | 5% |

**Estimasi Kesiapan: ~38%** (arsitektur+UI ≈ 60%, backend integrasi ≈ 25%, missing ≈ 15%)

---

## 2. Status Detail Per Modul

### 2.1 ✅ POS Kasir Offline-First — COMPLETED

| Aspek | Status |
|-------|:------:|
| Fast Cashier Grid, Category Filter, Barber Picker | ✅ |
| Dexie.js IndexedDB (7 tables, v2 schema) | ✅ |
| Service Worker (network-first + cache-first) | ✅ |
| Background Sync + Cache Management | ✅ |
| Sync Engine (idempotent via `offline_id`) | ✅ |
| Multi-Payment (Cash, QRIS, EDC, e-Wallet, Split) | ✅ |
| Pricing Engine + PPN 11% + Manual Discount Limit | ✅ |
| Promo Engine (Happy Hour / scheduled) | ✅ |
| Void/Refund + PIN Manager Authorization | ✅ |
| Cash Reconciliation / Drawer Handover | ✅ |
| Transaction History (synced/pending) | ✅ |
| Offline Page Fallback | ✅ |
| E-Receipt Template | ⚠️ Ada, tanpa WhatsApp API |
| Thermal Printing | ❌ Belum ada |

### 2.2 ✅ Auth, RBAC & Supervisor PIN — COMPLETED

| Aspek | Status |
|-------|:------:|
| 5 Roles (SUPER_ADMIN → BARBER) | ✅ |
| 12 Menu Modules + Action Permission Matrix | ✅ |
| Dynamic Custom Roles (add/edit/delete) | ✅ |
| Supervisor PIN Modal (6-digit) | ✅ |
| Email/Password + 6-Digit PIN Login | ✅ |
| Server-Side Session Context | ✅ |
| Route Middleware Protection | ✅ |
| Auth Callback + Forbidden Page | ✅ |

### 2.3 ✅ Supply Chain (PO, RTV, Stock Transfer) — COMPLETED

| Aspek | Status |
|-------|:------:|
| Purchasing Console + Auto-Reorder RPC | ✅ |
| PO Form, Panel, Issue, Receive | ✅ |
| RTV Console + Photo Evidence Upload | ✅ |
| Stock Transfer Pipeline (PENDING → RECEIVED) | ✅ |
| Journal Preview (auto-calc) | ✅ |
| Server Actions (1200+ lines, RPC calls) | ✅ |
| Online-only (correctly no IndexedDB queue) | ✅ |
| Demo Fallback | ✅ |

### 2.4 ✅ Absensi GPS Geofencing + Selfie — COMPLETED

| Aspek | Status |
|-------|:------:|
| GPS Geofencing (distance calc + radius check) | ✅ |
| Selfie Capture + JPEG Compression (~60-120kB) | ✅ |
| IndexedDB Queue (attendance, haircut notes, leave) | ✅ |
| Supabase Sync Engine + Storage Upload | ✅ |
| Team Attendance View (Manager) | ✅ |
| Commission Tracker (Tier Progress) | ✅ |
| HRM Sync Bar (progress indicator) | ✅ |
| Background Sync Integration | ✅ |

### 2.5 🟡 Company Profile & Landing Page — FUNCTIONAL/DEMO

| Aspek | Status |
|-------|:------:|
| Apple Glassmorphism UI (hero, keunggulan, layanan, cabang) | ✅ |
| Dark/Light Mode Toggle | ✅ |
| Katalog Layanan | ✅ dari mock-data |
| Booking Dialog (WhatsApp link) | ⚠️ Tidak ada database reservation |
| Google Maps API Embed | ❌ PRD §3.1 |
| Real Reservation + Slot Availability | ❌ PRD §3.1 |

### 2.6 🟡 Settings — Users & RBAC Config — FUNCTIONAL/DEMO

| Aspek | Status |
|-------|:------:|
| User CRUD (add/edit/delete) | ✅ React state only |
| Permission Matrix Editor (per module + per action) | ✅ |
| Custom Roles (add/edit/delete) | ✅ |
| Role Badges (color-coded) | ✅ |
| Supabase Integration | ❌ `INITIAL_USERS` mock |

### 2.7 🟡 Settings — Branches — FUNCTIONAL/DEMO

| Aspek | Status |
|-------|:------:|
| Branch CRUD (add/edit/delete) | ✅ React state only |
| Geofencing Radius | ✅ `radiusMeters` |
| Open Hours | ✅ |
| Supabase Integration | ❌ `seedBranches` mock |

### 2.8 🟠 Inventory Management — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| Item CRUD (add/edit/delete dialog) | ✅ |
| SKU, Kategori (RETAIL/CONSUMABLE) | ✅ |
| Stok & Min Stok (low-stock highlight) | ✅ |
| Harga Beli/Jual, Satuan | ✅ |
| Supervisor PIN Gating | ✅ `hasActionPermission` |
| Search | ✅ |
| Supabase Integration | ❌ `INITIAL_ITEMS` state |

### 2.9 🟠 HRM — Employees — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| Employee CRUD (add/edit/delete) | ✅ |
| NIK, Nama, HP, Cabang, Jabatan | ✅ |
| Status Badge (AKTIF/NONAKTIF/CUTI) | ✅ |
| Gaji & Komisi% | ✅ |
| Foto (Inisial Avatar) | ✅ |
| Supervisor PIN Gating | ✅ |
| Supabase Integration | ❌ `INITIAL_EMPLOYEES` state |

### 2.10 🟠 Payroll & Komisi — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| Payroll Table (gaji pokok, komisi, bonus, total) | ✅ |
| KPI Cards (total payroll, total komisi, avg) | ✅ |
| Commission Tiers Logic (`lib/hrm/commission.ts`) | ✅ |
| Commission Tracker UI | ✅ |
| Auto-Calc from Attendance/Transactions | ❌ Hardcoded |
| Payroll Period Management | ❌ PRD §3.5 |
| Slip Gaji Generation | ❌ PRD §3.5 |
| Payroll Journal Entry | ❌ PRD §3.8 |

### 2.11 🟠 Finance & Akuntansi — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| CoA Panel (hierarchical, expand/collapse) | ✅ |
| Journal Panel (filter by source, expand detail) | ✅ |
| Laba Rugi / P&L | ✅ |
| Neraca / Balance Sheet | ✅ |
| Arus Kas / Cash Flow | ✅ |
| OpEx Report | ✅ |
| Auto-Journal from POS/PO/RTV | ❌ PRD §3.8 |
| Manual Journal Entry Form | ❌ PRD §3.8 |
| Supabase Integration | ❌ `DEMO_COA`, `DEMO_JOURNAL_ENTRIES` |

### 2.12 🟠 CRM, Membership & WhatsApp — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| Customer Database + Tier System | ✅ |
| Loyalty Points + Transaction Log | ✅ |
| Membership Packages (4 paket) | ✅ |
| Active Subscriptions + Session Tracking | ✅ |
| Happy Hour Promo Rules | ✅ |
| Customer Form CRUD | ❌ Read-only |
| POS Auto-Deduct Membership | ❌ PRD §3.9 |
| WhatsApp API Integration | ❌ PRD §3.9 |
| Automated Haircut Reminder | ❌ PRD §3.9 |
| Supabase Integration | ❌ All demo data |

### 2.13 🟠 Quality Control & SOP — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| Review Panel (star rating, search, filter) | ✅ |
| Escalation Panel (auto for <3 stars) | ✅ |
| SOP Inspection Panel (checklist, pass/fail) | ✅ |
| SOP Inspection Form (input) | ❌ Read-only |
| Manager Response Form | ❌ |
| Supabase Integration | ❌ All demo data |

### 2.14 🟠 Manajemen Aset — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| Asset Register (tracking per cabang) | ✅ |
| Depreciation Panel (straight-line) | ✅ |
| Maintenance Calendar | ✅ |
| KPI Cards (total beli, nilai buku, akumulasi) | ✅ |
| Asset CRUD Form | ❌ Read-only |
| Auto-Journal for Depreciation | ❌ PRD §3.8, §3.11 |
| Supabase Integration | ❌ `DEMO_ASSETS` |

### 2.15 🟠 Executive BI Analytics — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| KPI Cards (Revenue, Margin, AOV, Transactions) | ✅ |
| Peak Hours Heatmap (7-day × hourly) | ✅ |
| Revenue Trend Charts (Area, Bar — Recharts) | ✅ |
| Barber Leaderboard | ✅ |
| Branch Comparison | ✅ |
| Weekly Revenue | ✅ |
| Real Aggregation from Supabase | ❌ All `BI_KPIS` hardcoded |
| Date Range Filter | ❌ Not on BI page |

### 2.16 🟠 Reports (Executive) — UI ONLY/MOCK

| Aspek | Status |
|-------|:------:|
| Date Range Selector (today/7d/month/custom) | ✅ |
| Chart Views (daily/weekly/monthly) | ✅ |
| Monthly Revenue (AreaChart) | ✅ |
| Real Data | ❌ All demo |
| Export (CSV/PDF) | ❌ Not implemented |

### 2.17 ⬜ Settings — General — STUB

| Aspek | Status |
|-------|:------:|
| Settings Display (readonly cards) | ✅ Minimal |
| Edit Settings | ❌ No form |
| Supabase Integration | ❌ Static display |

---

## 3. Infrastruktur & Backend

### 3.1 Supabase Migrations (DDL) — 26 tables, 12 migrations, SCHEMA COMPLETE ✅

| Migration | Cover |
|-----------|-------|
| `000000_extensions_and_enums` | 6 ENUM types |
| `000100_core_tables` | branches, users, attendances, products, categories, inventory |
| `000200_supply_chain_tables` | vendors, PO, PR, stock_transfers (+items) |
| `000300_sales_crm_quality_tables` | customers, transactions, ratings, SOP, audit_logs |
| `000400_finance_assets_tables` | CoA, journals, assets |
| `000500_indexes` | Performance + RLS-predicate indexes |
| `000600_functions_and_triggers` | Auth helpers, audit log, PIN hash/verify/lockout |
| `000700_rls_policies` | Row Level Security for all 26 tables |
| `000800_storage_buckets` | Selfie, portfolio, RTV evidence + policies |
| `000900_pos_support_and_fraud_controls` | POS functions, fraud controls |
| `001000_hrm_attendance_leave_and_selfie` | HRM offline-first support |
| `001100_supply_chain_auto_reorder_rtv_transfers` | Auto-reorder, RTV, transfer RPCs |
| Seed Data | branches, users, CoA, commission tiers |

### 3.2 State Management (TRD §1.1)

| Library | TRD Spec | Actual | Gap |
|---------|----------|--------|-----|
| TanStack Query | Required | **NOT USED** — zero imports | 🔴 Critical |
| Zustand | Required | **NOT USED** — no stores | 🔴 Critical |
| React Context | — | ✅ WorkspaceProvider, ThemeProvider | — |

### 3.3 PWA & Supabase Client — ALL COMPLETE ✅

---

## 4. Fitur MISSING dari PRD/TRD

| # | Fitur | PRD Ref |
|---|-------|---------|
| 1 | WhatsApp API Integration (e-receipt, reminder) | §3.2, §3.9 |
| 2 | Bluetooth/USB Thermal Printing | §3.2 |
| 3 | Google Maps API Embed | §3.1 |
| 4 | Real Online Reservation + Slot Availability | §3.1 |
| 5 | TanStack Query Integration | TRD §1.1 |
| 6 | Zustand Store | TRD §1.1 |
| 7 | Supabase Realtime Subscriptions | TRD §1.1 |
| 8 | Auto-Journal Posting (POS/PO/RTV/Payroll) | §3.8 |
| 9 | Slip Gaji Generator | §3.5 |
| 10 | Export CSV/PDF | — |
| 11 | Customer CRUD (add/edit) | §3.9 |
| 12 | SOP Inspection Form Input | §3.10 |
| 13 | Manual Journal Entry Form | §3.8 |
| 14 | Asset CRUD Form | §3.11 |
| 15 | Payroll Period Management | §3.5 |
| 16 | Membership Auto-Deduction at POS | §3.9 |

---

## 5. Action Plan — Prioritas Perbaikan

### 🔴 P1: Kritis (Blocking Produksi)

| # | Task | Modul | Estimasi |
|---|------|-------|----------|
| 1 | Integrasikan TanStack Query ke server actions | Semua | 2 hari |
| 2 | Buat Zustand stores (active branch, user, offline queue) | Semua | 1 hari |
| 3 | Koneksikan Inventory page ke Supabase | Inventory | 1 hari |
| 4 | Koneksikan Employee page ke Supabase | HRM | 1 hari |
| 5 | Koneksikan Payroll ke data nyata | HRM | 2 hari |

### 🟠 P2: Penting (Feature Parity)

| # | Task | Modul | Estimasi |
|---|------|-------|----------|
| 6 | Auto-Journal Posting (POS, PO, RTV, Payroll) | Finance | 3 hari |
| 7 | Koneksikan CRM ke Supabase | CRM | 2 hari |
| 8 | Koneksikan Finance ke Supabase | Finance | 3 hari |
| 9 | Koneksikan QC ke Supabase + SOP form | QC | 2 hari |
| 10 | Koneksikan Assets ke Supabase + CRUD | Assets | 2 hari |
| 11 | Koneksikan BI Dashboard ke Supabase | BI | 2 hari |
| 12 | Koneksikan Settings ke Supabase | Settings | 2 hari |
| 13 | WhatsApp API integration | POS, CRM | 3 hari |
| 14 | Membership auto-deduction at POS | POS, CRM | 1 hari |

### 🟡 P3: Enhancements

| # | Task | Modul | Estimasi |
|---|------|-------|----------|
| 15 | Export CSV/PDF | Reports, Finance, HRM | 2 hari |
| 16 | Google Maps embed | Company Profile | 1 hari |
| 17 | Supabase Realtime subscriptions | BI, Reports | 1 hari |
| 18 | Slip Gaji generator (PDF print) | HRM | 1 hari |
| 19 | Bluetooth thermal printing | POS | 2 hari |
| 20 | Payroll period management | HRM | 2 hari |
| 21 | Manual journal entry form | Finance | 1 hari |
| 22 | Real online reservation + slots | Company Profile | 3 hari |

---

## 6. Arsitektur & Statistik

```
┌─────────────────────────────────────────────────┐
│  PWA Shell (SW + Manifest + Offline Page)       │
├─────────────────────────────────────────────────┤
│  Apple Glassmorphism UI (12+ modules)           │
│  ├── POS Terminal ✅ (offline-first, Dexie.js)  │
│  ├── Attendance Console ✅ (GPS+Selfie+Dexie)   │
│  ├── Supply Chain ✅ (Server Actions + RPC)     │
│  └── 9 other modules 🟠 (demo data)             │
├─────────────────────────────────────────────────┤
│  Sync Layer                                     │
│  ├── lib/pos/sync.ts (POS → Supabase)          │
│  ├── lib/hrm/sync.ts (HRM → Supabase)          │
│  └── lib/pwa/background-sync.ts (SW trigger)    │
├─────────────────────────────────────────────────┤
│  Auth & RBAC (5 roles, 12 modules, PIN modal)   │
├─────────────────────────────────────────────────┤
│  Backend: Supabase PostgreSQL                   │
│  26 tables ✅ | RLS ✅ | Triggers ✅           │
│  Storage ✅ | RPCs ✅ | Seed ✅                 │
├─────────────────────────────────────────────────┤
│  ⚠️ GAP: Most modules read DEMO, not Supabase   │
└─────────────────────────────────────────────────┘
```

| Metric | Value |
|--------|-------|
| Total Source Files | ~110 |
| Page Components | 20 |
| Client Components | 35+ |
| Server Actions Files | 4 |
| Lib Modules | 40+ |
| Supabase Migrations | 12 + 1 seed |
| Demo Data Files | 10 |
| Estimated Total Lines | ~15,000+ |

---

## 7. Kesimpulan

**Fondasi arsitektur sangat solid:**

1. **Database schema lengkap** — 26 tabel, RLS, triggers, RPC functions.
2. **POS offline-first berfungsi** — Dexie.js + sync engine + background sync.
3. **HRM attendance offline-first berfungsi** — GPS geofencing + selfie + IndexedDB + Supabase sync.
4. **Supply chain berfungsi** — PO, RTV, Stock Transfer dengan server actions + RPC.
5. **RBAC lengkap** — 5 roles, 12 modules, action permissions, custom roles, supervisor PIN.

**Kesenjangan utama:** Modul Inventory, Employees, Payroll, Finance, CRM, QC, Assets, BI masih pakai demo data. Database schema sudah siap — tinggal buat server actions + ganti `useState(INITIAL_DATA)` dengan TanStack Query.

**Estimasi effort P1+P2: ~25 hari** (~6-8 minggu, 1 developer full-time).


