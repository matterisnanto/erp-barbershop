# Technical Requirement Document (TRD) — Versi 4.0 Final
## BarberX ERP — Technical Architecture, Complete Database Schema & CI/CD Error Gate

---

## 1. Arsitektur Sistem & Stack Teknologi

### 1.1 Stack Teknologi Utama
- **Frontend Framework**: Next.js 14+ (App Router, TypeScript Strict Mode)
- **UI & Styling**: Tailwind CSS + Shadcn UI + Framer Motion (Style: Apple Glassmorphism)
- **Offline Storage & Engine**: Dexie.js (Wrapper IndexedDB) + Service Worker (PWA Workbox)
- **Backend & Database**: Supabase (PostgreSQL, Row Level Security / RLS, Auth JWT, Storage, Realtime)
- **State Management**: TanStack Query (React Query) + Zustand
- **Ikonografi & Visual**: Lucide React + Recharts (untuk Dashboard BI)

---

## 2. Skema Database Lengkap (PostgreSQL DDL 100% Executable)

```sql
-- ENUMS
CREATE TYPE user_role AS ENUM ('SUPER_ADMIN', 'AREA_MANAGER', 'BRANCH_MANAGER', 'CASHIER', 'BARBER');
CREATE TYPE transfer_status AS ENUM ('PENDING', 'APPROVED', 'SHIPPED', 'RECEIVED', 'REJECTED');
CREATE TYPE transaction_status AS ENUM ('COMPLETED', 'VOID', 'REFUNDED');
CREATE TYPE payment_method AS ENUM ('CASH', 'QRIS', 'EDC', 'SPLIT');
CREATE TYPE return_reason AS ENUM ('DEFECTIVE', 'WRONG_ITEM', 'EXPIRED', 'DAMAGED_IN_TRANSIT');
CREATE TYPE return_status AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SHIPPED', 'COMPLETED', 'REJECTED');

-- 1. Branches
CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    phone VARCHAR(30),
    latitude NUMERIC(10, 8) NOT NULL,
    longitude NUMERIC(11, 8) NOT NULL,
    radius_meters INT DEFAULT 50,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Users & Authentication Extension
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id),
    role user_role NOT NULL DEFAULT 'BARBER',
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(30),
    pin_code VARCHAR(255), -- Hashed 6-digit PIN
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Attendances (Geofencing GPS + Selfie)
CREATE TABLE attendances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) NOT NULL,
    branch_id UUID REFERENCES branches(id) NOT NULL,
    clock_in TIMESTAMP WITH TIME ZONE NOT NULL,
    clock_out TIMESTAMP WITH TIME ZONE,
    latitude NUMERIC(10, 8) NOT NULL,
    longitude NUMERIC(11, 8) NOT NULL,
    selfie_url TEXT NOT NULL,
    is_within_radius BOOLEAN DEFAULT TRUE,
    status VARCHAR(30) DEFAULT 'PRESENT',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Product Categories & Products
CREATE TABLE product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES product_categories(id),
    name VARCHAR(150) NOT NULL,
    sku VARCHAR(50) UNIQUE NOT NULL,
    barcode VARCHAR(50),
    type VARCHAR(20) CHECK (type IN ('SERVICE', 'RETAIL', 'CONSUMABLE')),
    cost_price DECIMAL(12,2) DEFAULT 0,
    retail_price DECIMAL(12,2) DEFAULT 0,
    commission_rate DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Branch Inventory Stocks
CREATE TABLE branch_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID REFERENCES branches(id) NOT NULL,
    product_id UUID REFERENCES products(id) NOT NULL,
    stock_qty DECIMAL(12,2) DEFAULT 0,
    min_stock_alert INT DEFAULT 5,
    max_stock_target INT DEFAULT 50,
    UNIQUE(branch_id, product_id)
);

-- 6. Vendors & Purchasing
CREATE TABLE vendors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    contact_name VARCHAR(100),
    phone VARCHAR(30),
    email VARCHAR(100),
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_number VARCHAR(50) UNIQUE NOT NULL,
    branch_id UUID REFERENCES branches(id) NOT NULL,
    vendor_id UUID REFERENCES vendors(id) NOT NULL,
    status VARCHAR(30) DEFAULT 'DRAFT', -- DRAFT, ORDERED, RECEIVED, CANCELLED
    total_amount DECIMAL(12,2) DEFAULT 0,
    created_by UUID REFERENCES users(id) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_order_id UUID REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) NOT NULL,
    quantity DECIMAL(12,2) NOT NULL,
    unit_cost DECIMAL(12,2) NOT NULL
);

-- 7. Purchase Returns (Return to Vendor - RTV)
CREATE TABLE purchase_returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number VARCHAR(50) UNIQUE NOT NULL,
    purchase_order_id UUID REFERENCES purchase_orders(id) NOT NULL,
    branch_id UUID REFERENCES branches(id) NOT NULL,
    vendor_id UUID REFERENCES vendors(id) NOT NULL,
    status return_status DEFAULT 'DRAFT',
    reason return_reason NOT NULL,
    proof_photo_url TEXT,
    total_refund_amount DECIMAL(12,2) DEFAULT 0,
    debit_note_number VARCHAR(50),
    created_by UUID REFERENCES users(id) NOT NULL,
    approved_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE purchase_return_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_return_id UUID REFERENCES purchase_returns(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) NOT NULL,
    quantity DECIMAL(12,2) NOT NULL,
    unit_cost DECIMAL(12,2) NOT NULL,
    total_cost DECIMAL(12,2) NOT NULL
);

-- 8. Stock Transfers
CREATE TABLE stock_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_branch_id UUID REFERENCES branches(id) NOT NULL,
    target_branch_id UUID REFERENCES branches(id) NOT NULL,
    requested_by UUID REFERENCES users(id) NOT NULL,
    approved_by UUID REFERENCES users(id),
    status transfer_status DEFAULT 'PENDING',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE stock_transfer_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transfer_id UUID REFERENCES stock_transfers(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) NOT NULL,
    quantity DECIMAL(12,2) NOT NULL
);

-- 9. Customers & Barber Haircut Notes
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(30) UNIQUE NOT NULL,
    loyalty_points INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE barber_haircut_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) NOT NULL,
    barber_id UUID REFERENCES users(id) NOT NULL,
    notes TEXT NOT NULL,
    photo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Tiered Commission Rules
CREATE TABLE commission_tiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role user_role DEFAULT 'BARBER',
    min_revenue DECIMAL(12,2) NOT NULL,
    max_revenue DECIMAL(12,2),
    commission_percentage DECIMAL(5,2) NOT NULL,
    bonus_amount DECIMAL(12,2) DEFAULT 0
);

-- 11. Transactions & Fraud Control
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offline_id VARCHAR(100) UNIQUE,
    branch_id UUID REFERENCES branches(id) NOT NULL,
    cashier_id UUID REFERENCES users(id) NOT NULL,
    customer_id UUID REFERENCES customers(id),
    total_amount DECIMAL(12,2) NOT NULL,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    final_amount DECIMAL(12,2) NOT NULL,
    payment_method payment_method NOT NULL,
    status transaction_status DEFAULT 'COMPLETED',
    void_reason TEXT,
    approved_by_manager_id UUID REFERENCES users(id),
    is_synced_offline BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE transaction_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) NOT NULL,
    barber_id UUID REFERENCES users(id),
    price DECIMAL(12,2) NOT NULL,
    commission_amount DECIMAL(12,2) DEFAULT 0,
    quantity INT DEFAULT 1
);

-- 12. Cash Reconciliations
CREATE TABLE cash_reconciliations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID REFERENCES branches(id) NOT NULL,
    cashier_id UUID REFERENCES users(id) NOT NULL,
    opening_amount DECIMAL(12,2) NOT NULL,
    system_expected_amount DECIMAL(12,2) NOT NULL,
    actual_physical_amount DECIMAL(12,2) NOT NULL,
    discrepancy_amount DECIMAL(12,2) NOT NULL,
    notes TEXT,
    shift_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. Audit Logs
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100),
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 14. Finance Accounting (CoA & Journals)
CREATE TABLE chart_of_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(30) CHECK (type IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'))
);

CREATE TABLE journal_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID REFERENCES branches(id) NOT NULL,
    entry_date DATE DEFAULT CURRENT_DATE,
    description VARCHAR(255) NOT NULL,
    reference VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE journal_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    journal_entry_id UUID REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id UUID REFERENCES chart_of_accounts(id) NOT NULL,
    debit DECIMAL(12,2) DEFAULT 0,
    credit DECIMAL(12,2) DEFAULT 0
);

-- 15. Customer Ratings & SOP Quality Control
CREATE TABLE customer_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id) NOT NULL,
    barber_id UUID REFERENCES users(id) NOT NULL,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE sop_inspections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID REFERENCES branches(id) NOT NULL,
    inspector_id UUID REFERENCES users(id) NOT NULL,
    is_tools_sanitized BOOLEAN DEFAULT TRUE,
    is_towels_clean BOOLEAN DEFAULT TRUE,
    is_floor_clean BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- INDEXES
CREATE INDEX idx_users_branch ON users(branch_id);
CREATE INDEX idx_inventory_branch_prod ON branch_inventory(branch_id, product_id);
CREATE INDEX idx_transactions_branch_date ON transactions(branch_id, created_at);
CREATE INDEX idx_journal_branch_date ON journal_entries(branch_id, entry_date);
```

---

## 3. Skema Offline Dexie.js (POS Local Store)

```typescript
import Dexie, { Table } from 'dexie';

export interface OfflineTransaction {
  localId?: number;
  offlineGuid: string;
  branchId: string;
  cashierId: string;
  customerId?: string;
  items: Array<{
    productId: string;
    barberId?: string;
    price: number;
    quantity: number;
    commissionAmount: number;
  }>;
  totalAmount: number;
  discountAmount: number;
  finalAmount: number;
  paymentMethod: string;
  synced: number; // 0 = Pending, 1 = Synced
  createdAt: string;
}

export class BarberXLocalDB extends Dexie {
  offlineTransactions!: Table<OfflineTransaction>;

  constructor() {
    super('BarberXLocalDB');
    this.version(1).stores({
      offlineTransactions: '++localId, offlineGuid, synced, branchId, cashierId'
    });
  }
}

export const localDb = new BarberXLocalDB();
```

---

## 4. Script Verification Command (Zero Build Error)

Pengujian wajib yang dijalankan sebelum git push:
```bash
# 1. Typechecking
npx tsc --noEmit

# 2. Linting
npm run lint

# 3. Production Build Test
npm run build
```
