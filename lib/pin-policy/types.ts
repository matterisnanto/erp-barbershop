import type { UserRole } from "@/lib/auth/rbac";

/**
 * Minimum role level required to authorise a PIN-gated action.
 *
 * Hierarchy: SUPER_ADMIN > AREA_MANAGER > BRANCH_MANAGER > CASHIER > BARBER
 */
export const PIN_ROLE_LEVELS = [
  "SUPER_ADMIN",
  "AREA_MANAGER",
  "BRANCH_MANAGER",
] as const;

export type PinRoleLevel = (typeof PIN_ROLE_LEVELS)[number];

export const PIN_ROLE_LEVEL_LABELS: Record<PinRoleLevel, string> = {
  SUPER_ADMIN: "Super Admin Saja",
  AREA_MANAGER: "Super Admin & Area Manager",
  BRANCH_MANAGER: "Branch Manager ke Atas",
};

/**
 * Check whether `userRole` meets the minimum role requirement.
 * Uses the hierarchy: SUPER_ADMIN ≥ AREA_MANAGER ≥ BRANCH_MANAGER.
 */
const ROLE_HIERARCHY: Record<UserRole, number> = {
  SUPER_ADMIN: 5,
  AREA_MANAGER: 4,
  BRANCH_MANAGER: 3,
  CASHIER: 2,
  BARBER: 1,
};

const LEVEL_HIERARCHY: Record<PinRoleLevel, number> = {
  SUPER_ADMIN: 5,
  AREA_MANAGER: 4,
  BRANCH_MANAGER: 3,
};

export function roleMeetsMinimum(userRole: UserRole, minLevel: PinRoleLevel): boolean {
  return (ROLE_HIERARCHY[userRole] ?? 0) >= (LEVEL_HIERARCHY[minLevel] ?? 99);
}

// ─── Sensitive Action Definitions ──────────────────────────────────────────────

export interface SensitiveAction {
  id: string;
  label: string;
  description: string;
}

export interface SensitiveActionGroup {
  id: string;
  label: string;
  icon: string; // lucide icon name
  actions: SensitiveAction[];
}

export const SENSITIVE_ACTION_GROUPS: SensitiveActionGroup[] = [
  {
    id: "pos_transactions",
    label: "Kasir & Transaksi POS",
    icon: "ShoppingCart",
    actions: [
      { id: "pos_void", label: "Void / Pembatalan Transaksi", description: "Membutuhkan PIN: Super Admin / Area Manager / Branch Manager" },
      { id: "pos_refund", label: "Refund / Retur Penjualan", description: "Mengembalikan dana ke pelanggan" },
      { id: "pos_discount_override", label: "Diskon Manual / Override Harga", description: "Override harga melebihi batas threshold" },
    ],
  },
  {
    id: "master_catalog",
    label: "Master Data & Katalog",
    icon: "Package",
    actions: [
      { id: "catalog_price_edit", label: "Tambah / Edit / Hapus Harga Layanan & Produk", description: "Perubahan harga produk dan layanan" },
      { id: "catalog_category_manage", label: "Tambah / Edit / Hapus Kategori & Paket Membership", description: "Manajemen kategori katalog" },
    ],
  },
  {
    id: "stock_inventory",
    label: "Stok & Inventaris",
    icon: "Boxes",
    actions: [
      { id: "stock_opname_adjust", label: "Penyesuaian Stok Manual (Stock Opname)", description: "Adjustment stok fisik vs sistem" },
      { id: "stock_transfer_approve", label: "Persetujuan Transfer Stok Antar-Cabang & RTV", description: "Transfer antar cabang dan retur pembelian" },
    ],
  },
  {
    id: "hrm_payroll",
    label: "Penggajian & Karyawan (HRM)",
    icon: "Users",
    actions: [
      { id: "hrm_employee_manage", label: "Tambah / Edit / Hapus Data Karyawan", description: "Manajemen data master karyawan" },
      { id: "hrm_salary_edit", label: "Ubah Gaji Pokok & Persentase Komisi Barber", description: "Perubahan komponen gaji" },
      { id: "hrm_payroll_approve", label: "Approval & Pencairan Payroll", description: "Persetujuan pembayaran gaji" },
    ],
  },
  {
    id: "finance_assets",
    label: "Keuangan & Aset",
    icon: "Wallet",
    actions: [
      { id: "finance_journal_manual", label: "Input / Edit Jurnal Penyesuaian Manual", description: "Jurnal manual double-entry" },
      { id: "asset_delete", label: "Pelepasan / Hapus Aset Perusahaan", description: "Disposal atau penghapusan aset" },
    ],
  },
  {
    id: "system_access",
    label: "Akses Sistem",
    icon: "Shield",
    actions: [
      { id: "settings_user_manage", label: "Tambah / Edit / Hapus Pengguna & Cabang", description: "Manajemen user dan branch" },
      { id: "settings_role_matrix", label: "Pengubahan Matriks Hak Akses Peran (Role)", description: "Perubahan permission matrix" },
    ],
  },
];

/** All action IDs flat array. */
export const ALL_SENSITIVE_ACTION_IDS = SENSITIVE_ACTION_GROUPS.flatMap((g) =>
  g.actions.map((a) => a.id),
);

// ─── PIN Policy Config (persisted in localStorage) ─────────────────────────────

export interface PinPolicyEntry {
  enabled: boolean;
  minRole: PinRoleLevel;
}

export type PinPolicyConfig = Record<string, PinPolicyEntry>;

/** Default config: all actions enabled, default min role is Branch Manager ke Atas. */
export const DEFAULT_PIN_POLICY: PinPolicyConfig = Object.fromEntries(
  ALL_SENSITIVE_ACTION_IDS.map((id) => [
    id,
    { enabled: true, minRole: "BRANCH_MANAGER" as PinRoleLevel },
  ]),
);

// ─── Audit Log ─────────────────────────────────────────────────────────────────

export interface PinAuditLogEntry {
  id: string;
  actionId: string;
  actionLabel: string;
  performedBy: string;
  performedByRole: UserRole;
  authorizedBy: string;
  authorizedByRole: UserRole;
  payloadChanges: string;
  timestamp: string;
}

export const PIN_POLICY_STORAGE_KEY = "barberx_pin_policy";
