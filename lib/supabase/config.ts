/**
 * Central Supabase configuration.
 *
 * The app is designed to boot without a backend: when the env vars are empty
 * every data layer falls back to the demo fixtures in `lib/mock-data.ts`, so
 * `next build` and `npm run dev` work before Supabase is provisioned.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** True when the public URL + anon key are present. */
export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
}

/**
 * True when the service-role key is present. Required for the 6-digit PIN
 * login (PIN verification + session minting are server-only operations).
 */
export function hasServiceRoleKey(): boolean {
  return SUPABASE_SERVICE_ROLE_KEY.length > 0;
}

export const SUPABASE_SETUP_HINT =
  "Supabase belum dikonfigurasi. Salin .env.example ke .env.local lalu isi " +
  "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.";
