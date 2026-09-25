"use server";

import {
  homePathForRole,
  isUserRole,
  type UserRole,
} from "@/lib/auth/rbac";
import {
  hasServiceRoleKey,
  isSupabaseConfigured,
  SUPABASE_SETUP_HINT,
} from "@/lib/supabase/config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";

export interface AuthActionResult {
  ok: boolean;
  message?: string;
  redirectTo?: string;
}

const PIN_PATTERN = /^[0-9]{6}$/;

function translateAuthError(message: string): string {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Email atau password salah.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Cek inbox Anda.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many")) {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  }
  if (normalized.includes("fetch failed") || normalized.includes("network")) {
    return "Tidak dapat menghubungi Supabase. Periksa koneksi internet.";
  }

  return message;
}

async function resolveRole(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  userId: string,
): Promise<UserRole | null> {
  const { data } = await supabase
    .from("users")
    .select("role")
    .eq("id", userId)
    .maybeSingle<{ role: unknown }>();

  return isUserRole(data?.role) ? data.role : null;
}

/** Email + password sign-in for managers, area managers and super admin. */
export async function signInWithPasswordAction(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: SUPABASE_SETUP_HINT };
  }

  const email = input.email.trim();

  if (!email || !input.password) {
    return { ok: false, message: "Email dan password wajib diisi." };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: input.password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        message: translateAuthError(error?.message ?? "Login gagal."),
      };
    }

    const role = await resolveRole(supabase, data.user.id);

    return { ok: true, redirectTo: homePathForRole(role) };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? translateAuthError(error.message)
          : "Login gagal. Coba lagi.",
    };
  }
}

/**
 * 6-digit PIN sign-in for cashiers and barbers on shared tablets.
 *
 * The PIN is verified by `public.verify_pin()` (SECURITY DEFINER, revoked from
 * anon/authenticated, granted to service_role only) and the resulting session
 * is minted server-side, so the browser never sees a credential it could reuse.
 */
export async function signInWithPinAction(input: {
  identifier: string;
  pin: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: SUPABASE_SETUP_HINT };
  }

  if (!hasServiceRoleKey()) {
    return {
      ok: false,
      message:
        "Login PIN memerlukan SUPABASE_SERVICE_ROLE_KEY di server (.env.local).",
    };
  }

  const identifier = input.identifier.trim();

  if (!identifier) {
    return { ok: false, message: "Isi email, nomor HP, atau kode karyawan." };
  }

  if (!PIN_PATTERN.test(input.pin)) {
    return { ok: false, message: "PIN harus tepat 6 digit angka." };
  }

  try {
    const admin = createSupabaseServiceClient();

    const { data, error } = await admin.rpc("verify_pin", {
      p_identifier: identifier,
      p_pin: input.pin,
    });

    if (error) {
      return {
        ok: false,
        message: `Verifikasi PIN gagal: ${error.message}`,
      };
    }

    // `verify_pin` returns a single-row table; supabase-js may hand it back as
    // either an object or an array depending on the PostgREST response shape.
    const row = (Array.isArray(data) ? data[0] : data) as
      | {
          status?: string;
          message?: string;
          email?: string | null;
          role?: unknown;
        }
      | undefined;

    if (!row) {
      return { ok: false, message: "PIN tidak dapat diverifikasi." };
    }

    if (row.status !== "OK") {
      return {
        ok: false,
        message: row.message ?? "PIN tidak valid.",
      };
    }

    if (!row.email) {
      return { ok: false, message: "Akun tidak memiliki email terdaftar." };
    }

    // Mint a real session for the verified user without exposing a password.
    const { data: linkData, error: linkError } =
      await admin.auth.admin.generateLink({
        type: "magiclink",
        email: row.email,
      });

    const tokenHash = linkData?.properties?.hashed_token;

    if (linkError || !tokenHash) {
      return {
        ok: false,
        message: "Gagal membuat sesi login. Hubungi administrator.",
      };
    }

    const supabase = createSupabaseServerClient();
    const { error: verifyError } = await supabase.auth.verifyOtp({
      type: "magiclink",
      token_hash: tokenHash,
    });

    if (verifyError) {
      return {
        ok: false,
        message: `Sesi gagal dibuat: ${verifyError.message}`,
      };
    }

    const role = isUserRole(row.role) ? row.role : null;

    return { ok: true, redirectTo: homePathForRole(role) };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? translateAuthError(error.message)
          : "Login PIN gagal. Coba lagi.",
    };
  }
}

/** Clears the Supabase session cookies. */
export async function signOutAction(): Promise<void> {
  if (!isSupabaseConfigured()) return;

  try {
    const supabase = createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Already signed out / unreachable backend: nothing to clean up locally.
  }
}
