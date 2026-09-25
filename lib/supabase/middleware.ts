import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

import { isUserRole, type UserRole } from "@/lib/auth/rbac";
import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

export interface MiddlewareAuth {
  userId: string;
  email: string | null;
  role: UserRole | null;
}

export interface AuthContextResult {
  response: NextResponse;
  auth: MiddlewareAuth | null;
}

/**
 * Refreshes the Supabase session cookie and resolves the caller's RBAC role.
 *
 * Role lookup prefers `app_metadata.role` (only writable with the service-role
 * key, therefore trustworthy) and falls back to a single read of `public.users`
 * so the middleware still works on a freshly linked project.
 *
 * The pattern of re-creating the response inside `setAll` is required: cookies
 * set on the request must be copied onto the response for Server Components to
 * see the refreshed token.
 */
export async function getAuthContext(
  request: NextRequest,
): Promise<AuthContextResult> {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    return { response, auth: null };
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        response = NextResponse.next({ request });

        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { response, auth: null };
  }

  const claimRole: unknown = user.app_metadata?.role;
  let role: UserRole | null = isUserRole(claimRole) ? claimRole : null;

  if (!role) {
    const { data } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle<{ role: unknown }>();

    role = isUserRole(data?.role) ? data.role : null;
  }

  return {
    response,
    auth: { userId: user.id, email: user.email ?? null, role },
  };
}
