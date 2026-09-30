/**
 * Role-Based Access Control for BarberX ERP.
 *
 * This module is imported by middleware (Edge runtime) and by client
 * components, so it must stay free of any Node or server-only dependency.
 */

export const USER_ROLES = [
  "SUPER_ADMIN",
  "AREA_MANAGER",
  "BRANCH_MANAGER",
  "CASHIER",
  "BARBER",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin / Owner",
  AREA_MANAGER: "Area Manager",
  BRANCH_MANAGER: "Branch Manager",
  CASHIER: "Kasir",
  BARBER: "Barber / Stylist",
};

// ─── Dynamic Permission Matrix ───────────────────────────────────────
/** All menu modules that can be toggled per-role. */
export const MENU_MODULES = [
  "dashboard",
  "pos",
  "supply_chain",
  "inventory",
  "hrm",
  "barber_portal",
  "finance",
  "assets",
  "crm",
  "quality_control",
  "reports",
  "settings",
] as const;

export type MenuModule = (typeof MENU_MODULES)[number];

export const MENU_MODULE_LABELS: Record<MenuModule, string> = {
  dashboard: "Dashboard BI",
  pos: "POS Kasir",
  supply_chain: "Stok & Purchasing",
  inventory: "Stok & Inventaris",
  hrm: "Karyawan & Payroll",
  barber_portal: "Barber Portal",
  finance: "Keuangan",
  assets: "Aset",
  crm: "CRM & Membership",
  quality_control: "QA & Rating",
  reports: "Laporan Executive",
  settings: "Pengaturan",
};

export const MENU_MODULE_ICONS: Record<MenuModule, string> = {
  dashboard: "LayoutDashboard",
  pos: "ShoppingCart",
  supply_chain: "Truck",
  inventory: "Boxes",
  hrm: "Users",
  barber_portal: "Scissors",
  finance: "Wallet",
  assets: "BadgeDollarSign",
  crm: "Contact",
  quality_control: "ClipboardCheck",
  reports: "BarChart3",
  settings: "Settings",
};

/** Permission matrix: role → allowed menu modules. */
export type PermissionMatrix = Record<string, MenuModule[]>;

/** Default permissions for the built-in roles. */
export const DEFAULT_PERMISSIONS: PermissionMatrix = {
  SUPER_ADMIN: [...MENU_MODULES],                       // all
  AREA_MANAGER: [
    "dashboard", "pos", "supply_chain", "inventory", "hrm",
    "finance", "assets", "crm", "quality_control", "reports", "settings",
  ],
  BRANCH_MANAGER: [
    "dashboard", "pos", "supply_chain", "inventory", "hrm",
    "barber_portal", "crm", "quality_control", "settings",
  ],
  CASHIER: ["pos", "crm"],
  BARBER: ["barber_portal"],
};

/** Check whether a role has a specific module permission. */
export function hasModulePermission(
  role: string,
  module: MenuModule,
  matrix: PermissionMatrix,
): boolean {
  const allowed = matrix[role];
  if (!allowed) return false;
  return allowed.includes(module);
}

/** Roles allowed to authorise sensitive POS actions (void, refund, manual
 *  discount above the limit). Mirrors the SQL guard on `transactions`. */
export const PROTECTED_ROLES = new Set<string>(["SUPER_ADMIN", "BRANCH_MANAGER"]);

/** Check if a role is protected (cannot be deleted). */
export function isProtectedRole(role: string): boolean {
  return PROTECTED_ROLES.has(role);
}

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (USER_ROLES as readonly string[]).includes(value)
  );
}

export function roleLabel(role: UserRole): string {
  return ROLE_LABELS[role];
}

/**
 * Roles allowed to authorise sensitive POS actions (void, refund, manual
 * discount above the limit). Mirrors the SQL guard on `transactions`.
 */
export const MANAGER_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "AREA_MANAGER",
  "BRANCH_MANAGER",
];

export function isManagerRole(role: UserRole | null | undefined): boolean {
  return role ? MANAGER_ROLES.includes(role) : false;
}

/** Landing route per role after sign-in. */
export const ROLE_HOME: Record<UserRole, string> = {
  SUPER_ADMIN: "/erp-barber/dashboard",
  AREA_MANAGER: "/erp-barber/dashboard",
  BRANCH_MANAGER: "/erp-barber/dashboard",
  CASHIER: "/erp-barber/pos",
  BARBER: "/erp-barber/barber",
};

interface RouteAccessRule {
  prefix: string;
  roles: UserRole[];
}

/**
 * Routes reachable without a session. Everything not listed as public is
 * treated as dashboard content and requires authentication.
 */
export const PUBLIC_ROUTES = [
  "/",
  "/company-profile",
  "/erp-barber",
  "/login",
  "/forbidden",
  "/offline",
  "/auth",
] as const;

/**
 * Per-module role allow-list (PRD section 2). A path with no matching rule is
 * available to any authenticated staff member.
 */
export const ROUTE_ACCESS: RouteAccessRule[] = [
  {
    prefix: "/erp-barber/pos",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER", "CASHIER"],
  },
  {
    prefix: "/erp-barber/purchasing",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/inventory",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER", "CASHIER"],
  },
  {
    prefix: "/erp-barber/attendance",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/payroll",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/employees",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/barber",
    roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "BARBER"],
  },
  {
    prefix: "/erp-barber/finance",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/assets",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/crm",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER", "CASHIER"],
  },
  {
    prefix: "/erp-barber/qc",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/settings",
    roles: ["SUPER_ADMIN", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/branches",
    roles: ["SUPER_ADMIN", "BRANCH_MANAGER"],
  },
  {
    prefix: "/erp-barber/users",
    roles: ["SUPER_ADMIN"],
  },
  {
    prefix: "/erp-barber/executive",
    roles: ["SUPER_ADMIN", "AREA_MANAGER"],
  },
];

/** Longest-prefix match, so /supply-chain/purchase-returns wins over /supply-chain. */
export function rolesForPath(pathname: string): UserRole[] | null {
  const match = ROUTE_ACCESS.filter(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`),
  ).sort((a, b) => b.prefix.length - a.prefix.length)[0];

  return match ? match.roles : null;
}

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function canAccessPath(
  role: UserRole | null,
  pathname: string,
): boolean {
  const allowed = rolesForPath(pathname);
  if (!allowed) return true;
  if (!role) return false;

  return allowed.includes(role);
}

export function homePathForRole(role: UserRole | null): string {
  return role ? ROLE_HOME[role] : "/login";
}

/** Can this role open this module? Used to filter the sidebar. */
export function canAccessModule(role: UserRole, href: string): boolean {
  return canAccessPath(role, href);
}

// ─── Granular Action-Level Permissions ────────────────────────────────

export type ActionCategory = {
  id: string;
  label: string;
  module: MenuModule;
  actions: ActionDef[];
};

export type ActionDef = {
  id: string;
  label: string;
  description: string;
  /** When true, authorized roles can execute without extra PIN gate. */
  bypassPin?: boolean;
};

export const ACTION_CATEGORIES: ActionCategory[] = [
  {
    id: "pos_actions",
    label: "Modul POS Kasir",
    module: "pos",
    actions: [
      { id: "pos_void", label: "Void / Pembatalan Transaksi", description: "Membutuhkan PIN Manager" },
      { id: "pos_refund", label: "Refund / Retur Penjualan", description: "Membutuhkan PIN Manager" },
      { id: "pos_discount_override", label: "Diskon Manual / Override Harga (> 10%)", description: "Membutuhkan PIN Manager" },
      { id: "pos_cash_drawer", label: "Open Cash Drawer / Rekonsiliasi Kas Harian", description: "" },
    ],
  },
  {
    id: "stock_actions",
    label: "Modul Stok & Inventaris",
    module: "inventory",
    actions: [
      { id: "stock_opname_adjust", label: "Penyesuaian Stok Manual (Stock Opname)", description: "" },
      { id: "stock_transfer_approve", label: "Persetujuan Transfer Stok Antar-Cabang", description: "" },
      { id: "stock_return_vendor", label: "Retur Pembelian ke Supplier (RTV)", description: "" },
      { id: "inventory_view", label: "Akses Lihat Inventaris", description: "" },
      { id: "inventory_add", label: "Tambah Barang (Membutuhkan PIN Supervisor)", description: "Membutuhkan PIN Supervisor" },
      { id: "inventory_edit", label: "Edit Barang (Membutuhkan PIN Supervisor)", description: "Membutuhkan PIN Supervisor" },
      { id: "inventory_delete", label: "Hapus Barang (Membutuhkan PIN Supervisor)", description: "Membutuhkan PIN Supervisor" },
    ],
  },
  {
    id: "hrm_actions",
    label: "Modul Karyawan & Payroll",
    module: "hrm",
    actions: [
      { id: "hrm_attendance_override", label: "Koreksi Jam Absensi GPS / Shift", description: "" },
      { id: "hrm_payroll_approve", label: "Persetujuan & Pencairan Payroll / Komisi", description: "" },
      { id: "hrm_leave_approve", label: "Persetujuan Permohonan Cuti", description: "" },
      { id: "hrm_view", label: "Akses Lihat Karyawan", description: "" },
      { id: "hrm_add", label: "Tambah Karyawan Baru (Membutuhkan PIN Supervisor)", description: "Membutuhkan PIN Supervisor" },
      { id: "hrm_edit", label: "Edit Data & Gaji Karyawan (Membutuhkan PIN Supervisor)", description: "Membutuhkan PIN Supervisor" },
      { id: "hrm_delete", label: "Hapus / Nonaktifkan Karyawan (Membutuhkan PIN Supervisor)", description: "Membutuhkan PIN Supervisor" },
    ],
  },
  {
    id: "finance_actions",
    label: "Modul Keuangan & Pengaturan",
    module: "finance",
    actions: [
      { id: "finance_journal_manual", label: "Input Jurnal Penyesuaian Manual", description: "" },
      { id: "finance_export_report", label: "Export Laporan Keuangan (PDF/Excel)", description: "" },
      { id: "settings_user_branch_mgmt", label: "Tambah / Edit / Hapus Pengguna & Cabang", description: "" },
    ],
  },
];

/** Flat list of all action IDs. */
export const ALL_ACTION_IDS = ACTION_CATEGORIES.flatMap((cat) =>
  cat.actions.map((a) => a.id),
) as readonly string[];

export type ActionPermissionMatrix = Record<string, string[]>;

/** Which actions bypass the PIN gate for each built-in role. */
export const DEFAULT_ACTION_PERMISSIONS: ActionPermissionMatrix = {
  SUPER_ADMIN: [...ALL_ACTION_IDS],  // all — bypasses PIN
  AREA_MANAGER: [...ALL_ACTION_IDS],  // all — bypasses PIN
  BRANCH_MANAGER: [
    "pos_void", "pos_refund", "pos_discount_override", "pos_cash_drawer",
    "stock_opname_adjust", "stock_transfer_approve", "stock_return_vendor",
    "inventory_view", "inventory_add", "inventory_edit", "inventory_delete",
    "hrm_attendance_override", "hrm_payroll_approve", "hrm_leave_approve",
    "hrm_view", "hrm_add", "hrm_edit", "hrm_delete",
    "finance_journal_manual", "finance_export_report", "settings_user_branch_mgmt",
  ],
  CASHIER: ["pos_cash_drawer", "inventory_view", "hrm_view"],
  BARBER: [],
};

/** Check whether a role has a specific action permission. */
export function hasActionPermission(
  role: string,
  actionId: string,
  matrix: ActionPermissionMatrix,
): boolean {
  const allowed = matrix[role];
  if (!allowed) return false;
  return allowed.includes(actionId);
}
