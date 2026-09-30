import { NextResponse, type NextRequest } from "next/server";

import { canAccessPath, homePathForRole, isPublicPath } from "@/lib/auth/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthContext } from "@/lib/supabase/middleware";

/**
 * Edge middleware guarding every route.
 *
 *  1. Stealth cloaking: unauthenticated visitors typing /admin, /dashboard,
 *     or other internal paths see 404 instead of a login redirect.
 *  2. Refreshes the Supabase session cookie.
 *  3. ERP routes under /erp-barber/* require auth (except the login page).
 *  4. Signed-in users on /login get redirected to their role home.
 *  5. RBAC enforcement for role-based module access.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isSupabaseConfigured()) {
    return NextResponse.next();
  }

  const { response, auth } = await getAuthContext(request);
  const role = auth?.role ?? null;

  // ── Stealth Cloaking ─────────────────────────────────────────
  // Unauthenticated visitors hitting internal/admin paths get 404.
  const STEALTH_404_PATHS = [
    "/admin",
    "/dashboard",
    "/login",
    "/forbidden",
    "/hrm",
    "/pos",
    "/supply-chain",
    "/inventory",
    "/barber-portal",
    "/finance",
    "/assets",
    "/crm",
    "/quality-control",
    "/settings",
    "/reports",
  ];

  if (!auth) {
    const isStealth = STEALTH_404_PATHS.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    );

    if (isStealth) {
      return new NextResponse("Not Found", { status: 404 });
    }
  }

  // Already signed in: keep them off the login screen.
  if (pathname === "/erp-barber" && auth) {
    const home = homePathForRole(role);
    return NextResponse.redirect(new URL(home, request.url));
  }

  // Legacy /login redirect to /erp-barber
  if (pathname === "/login" && !auth) {
    return NextResponse.redirect(
      new URL("/erp-barber", request.url),
    );
  }

  if (pathname === "/login" && auth) {
    const home = homePathForRole(role);
    return NextResponse.redirect(new URL(home, request.url));
  }

  if (isPublicPath(pathname)) {
    return response;
  }

  // Everything under /erp-barber/* requires auth.
  if (pathname.startsWith("/erp-barber/")) {
    if (!auth) {
      // Stealth: return 404 instead of redirect to login.
      return new NextResponse("Not Found", { status: 404 });
    }

    if (!canAccessPath(role, pathname)) {
      const forbiddenUrl = new URL("/forbidden", request.url);
      forbiddenUrl.searchParams.set("path", pathname);
      return NextResponse.redirect(forbiddenUrl);
    }

    return response;
  }

  // Non-ERP non-public routes: stealth 404 for unauth, pass-through for auth.
  if (!auth) {
    return new NextResponse("Not Found", { status: 404 });
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Run on everything except Next internals and static assets, so the
     * session cookie stays fresh on page navigations only.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml)$).*)",
  ],
};
