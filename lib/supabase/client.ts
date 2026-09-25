"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  SUPABASE_ANON_KEY,
  SUPABASE_SETUP_HINT,
  SUPABASE_URL,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

/**
 * Browser client (anon key). Safe to expose — every table is protected by RLS.
 * Throws when Supabase is not configured so callers can decide between the
 * demo fallback and an error state.
 */
export function createSupabaseBrowserClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(SUPABASE_SETUP_HINT);
  }

  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

/** Non-throwing variant for UI that wants to degrade instead of crash. */
export function tryCreateSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;

  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
