import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_SETUP_HINT,
  SUPABASE_URL,
  hasServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

/**
 * Request-scoped client for Server Components, Server Actions and Route
 * Handlers. Sessions live in httpOnly cookies managed by `@supabase/ssr`;
 * token refresh happens in `middleware.ts`.
 */
export function createSupabaseServerClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(SUPABASE_SETUP_HINT);
  }

  const cookieStore = cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component render: cookies are read-only here.
          // Safe to ignore because middleware refreshes the session.
        }
      },
    },
  });
}

/**
 * Service-role client. Bypasses RLS, so it must never be reachable from the
 * browser. Used for the 6-digit PIN flow (verify + mint a session), seeding
 * and scheduled jobs.
 */
export function createSupabaseServiceClient(): SupabaseClient {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum diset. Operasi ini hanya boleh " +
        "berjalan di server (lihat .env.example).",
    );
  }

  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/** Non-throwing variant for demo-mode aware call sites. */
export function tryCreateSupabaseServerClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;

  return createSupabaseServerClient();
}
