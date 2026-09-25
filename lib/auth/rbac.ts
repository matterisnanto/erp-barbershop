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
  SUPER_ADMIN: "/",
  AREA_MANAGER: "/",
  BRANCH_MANAGER: "/",
  CASHIER: "/pos",
  BARBER: "/barber-portal",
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
  "/company-profile",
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
    prefix: "/pos",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER", "CASHIER"],
  },
  {
    prefix: "/supply-chain",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  {
    prefix: "/inventory",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER", "CASHIER"],
  },
  { prefix: "/hrm", roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"] },
  {
    prefix: "/barber-portal",
    roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "BARBER"],
  },
  { prefix: "/finance", roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"] },
  { prefix: "/assets", roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"] },
  {
    prefix: "/crm",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER", "CASHIER"],
  },
  {
    prefix: "/quality-control",
    roles: ["SUPER_ADMIN", "AREA_MANAGER", "BRANCH_MANAGER"],
  },
  { prefix: "/settings", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
  { prefix: "/reports", roles: ["SUPER_ADMIN", "AREA_MANAGER"] },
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
