import { NextResponse, type NextRequest } from "next/server";

import { canAccessPath, homePathForRole, isPublicPath } from "@/lib/auth/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthContext } from "@/lib/supabase/middleware";

/**
 * Edge middleware guarding every route.
 *
 *  1. refreshes the Supabase session cookie (kept fresh here, not in pages)
 *  2. sends signed-out visitors to /login with a `next` return path
 *  3. blocks roles from modules they are not allowed to open (/forbidden)
 *
 * In demo mode (no Supabase env vars) it is a pass-through so the UI can be
 * previewed before the backend is provisioned.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isSupabaseConfigured()) {
    return NextResponse.next();
  }

  const { response, auth } = await getAuthContext(request);
  const role = auth?.role ?? null;

  // Already signed in: keep them off the login screen.
  if (pathname === "/login" && auth) {
    const home = homePathForRole(role);

    if (home !== "/login") {
      return NextResponse.redirect(new URL(home, request.url));
    }
  }

  if (isPublicPath(pathname)) {
    return response;
  }

  // Everything else is dashboard content.
  if (!auth) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);

    return NextResponse.redirect(loginUrl);
  }

  if (!canAccessPath(role, pathname)) {
    const forbiddenUrl = new URL("/forbidden", request.url);
    forbiddenUrl.searchParams.set("path", pathname);

    return NextResponse.redirect(forbiddenUrl);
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
