"use server";

import { getSessionContext } from "@/lib/auth/session";
import { isManagerRole, isUserRole, roleLabel, type UserRole } from "@/lib/auth/rbac";
import type { ManagerAuthorization } from "@/lib/pos/types";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";

/**
 * Fraud-control server actions.
 *
 * Void, refund and manual discounts above 10% all funnel through
 * `authorizeManager()`. The PIN is verified server-side with the service-role
 * key, so a tampered client cannot mint an authorisation locally — and the
 * database independently re-checks the approver in
 * `guard_transaction_discount()`.
 */

const PIN_PATTERN = /^[0-9]{6}$/;

export interface ActionFailure {
  ok: false;
  message: string;
}

export type AuthorizeResult =
  | { ok: true; authorization: ManagerAuthorization; message: string }
  | ActionFailure;

interface VerifyPinRow {
  user_id: string | null;
  email: string | null;
  full_name: string | null;
  role: unknown;
  branch_id: string | null;
  status?: string;
  message?: string;
}

interface AuthorizeManagerInput {
  identifier: string;
  pin: string;
  /** Audit action label, e.g. VOID_TRANSACTION. */
  action: string;
  /** Branch the authorisation applies to. */
  branchId: string;
  context?: Record<string, unknown>;
}

function demoAuthorization(action: string): ManagerAuthorization {
  return {
    managerId: "demo-manager",
    managerName: "Mode Demo (PIN dilewati)",
    role: "BRANCH_MANAGER",
    action,
    isDemo: true,
    authorizedAt: new Date().toISOString(),
  };
}

/**
 * Verifies a manager's 6-digit PIN and records the authorisation in
 * `audit_logs`. Returns the demo authorisation when Supabase is not wired up
 * so the cashier UI stays explorable.
 */
async function authorizeManager(
  input: AuthorizeManagerInput,
): Promise<AuthorizeResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      authorization: demoAuthorization(input.action),
      message: "Mode demo: otorisasi PIN tidak diverifikasi ke server.",
    };
  }

  if (!hasServiceRoleKey()) {
    return {
      ok: false,
      message:
        "Otorisasi memerlukan SUPABASE_SERVICE_ROLE_KEY di server (.env.local).",
    };
  }

  const identifier = input.identifier.trim();

  if (!identifier) {
    return { ok: false, message: "Isi email, nomor HP, atau kode karyawan manager." };
  }

  if (!PIN_PATTERN.test(input.pin)) {
    return { ok: false, message: "PIN manager harus 6 digit angka." };
  }

  const session = await getSessionContext();

  if (!session) {
    return { ok: false, message: "Sesi staff tidak ditemukan. Silakan login ulang." };
  }

  try {
    const admin = createSupabaseServiceClient();
    const { data, error } = await admin.rpc("verify_pin", {
      p_identifier: identifier,
      p_pin: input.pin,
    });

    if (error) {
      return { ok: false, message: `Verifikasi PIN gagal: ${error.message}` };
    }

    const row = (Array.isArray(data) ? data[0] : data) as VerifyPinRow | undefined;

    if (!row) {
      return { ok: false, message: "PIN tidak dapat diverifikasi." };
    }

    if (row.status !== "OK" || !row.user_id) {
      return { ok: false, message: row.message ?? "PIN manager tidak valid." };
    }

    const role: UserRole | null = isUserRole(row.role) ? row.role : null;

    if (!isManagerRole(role)) {
      return {
        ok: false,
        message: `Akun ${roleLabel(role ?? "BARBER")} tidak berwenang melakukan otorisasi ini.`,
      };
    }

    if (role !== "SUPER_ADMIN" && row.branch_id !== input.branchId) {
      return {
        ok: false,
        message: "Manager pemberi otorisasi harus berada di cabang yang sama.",
      };
    }

    await admin.rpc("log_audit", {
      p_user_id: row.user_id,
      p_branch_id: input.branchId,
      p_action: input.action,
      p_entity_name: "transactions",
      p_entity_id: null,
      p_details: {
        authorized_by: row.user_id,
        authorized_by_name: row.full_name,
        performed_by: session.user.id,
        performed_by_name: session.user.name,
        ...(input.context ?? {}),
      },
    });

    return {
      ok: true,
      authorization: {
        managerId: row.user_id,
        managerName: row.full_name ?? "Manager",
        role: role ?? "BRANCH_MANAGER",
        action: input.action,
        isDemo: false,
        authorizedAt: new Date().toISOString(),
      },
      message: `Diotorisasi oleh ${row.full_name ?? "Manager"}.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Otorisasi manager gagal.",
    };
  }
}

export async function authorizeManagerPinAction(input: {
  identifier: string;
  pin: string;
  action: string;
  branchId: string;
  context?: Record<string, unknown>;
}): Promise<AuthorizeResult> {
  return authorizeManager(input);
}

export type VoidRefundResult =
  | { ok: true; authorization: ManagerAuthorization; message: string; synced: boolean }
  | ActionFailure;

/**
 * Applies a VOID or REFUND to a sale after manager authorisation.
 *
 * Works for both uploaded sales (`serverId` present) and sales still queued
 * locally: for the latter the status is stamped onto the Dexie row and the
 * authorisation travels with it when the queue is flushed.
 */
export async function applyTransactionActionAction(input: {
  offlineGuid: string;
  serverId: string | null;
  action: "VOID" | "REFUND";
  reason: string;
  identifier: string;
  pin: string;
  branchId: string;
}): Promise<VoidRefundResult> {
  const reason = input.reason.trim();

  if (reason.length < 4) {
    return { ok: false, message: "Alasan void/refund wajib diisi (min. 4 karakter)." };
  }

  const authorized = await authorizeManager({
    identifier: input.identifier,
    pin: input.pin,
    action: input.action === "VOID" ? "VOID_TRANSACTION" : "REFUND_TRANSACTION",
    branchId: input.branchId,
    context: { offline_guid: input.offlineGuid, reason, server_id: input.serverId },
  });

  if (!authorized.ok) return authorized;

  const nextStatus = input.action === "VOID" ? "VOID" : "REFUNDED";

  if (!isSupabaseConfigured() || !input.serverId) {
    return {
      ok: true,
      authorization: authorized.authorization,
      synced: false,
      message: input.serverId
        ? authorized.message
        : `${authorized.message} Transaksi masih lokal; status akan ikut terkirim saat sinkronisasi.`,
    };
  }

  try {
    const admin = createSupabaseServiceClient();
    const { error } = await admin
      .from("transactions")
      .update({
        status: nextStatus,
        void_reason: reason,
        approved_by_manager_id: authorized.authorization.managerId,
      })
      .eq("id", input.serverId);

    if (error) {
      return { ok: false, message: `Gagal memperbarui transaksi: ${error.message}` };
    }

    return {
      ok: true,
      authorization: authorized.authorization,
      synced: true,
      message: `Transaksi ditandai ${nextStatus}.`,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Gagal memperbarui transaksi.",
    };
  }
}

export interface ExpectedCashResult {
  ok: boolean;
  expectedSalesCash: number | null;
  source: "supabase" | "local";
  message: string;
}

/** System-expected cash for a shift, straight from Postgres when available. */
export async function fetchExpectedCashAction(input: {
  branchId: string;
  shiftDate: string;
}): Promise<ExpectedCashResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      expectedSalesCash: null,
      source: "local",
      message: "Mode demo: hitungan memakai data lokal perangkat.",
    };
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc("daily_cash_expected", {
      p_branch_id: input.branchId,
      p_shift_date: input.shiftDate,
    });

    if (error) {
      return {
        ok: false,
        expectedSalesCash: null,
        source: "local",
        message: error.message,
      };
    }

    return {
      ok: true,
      expectedSalesCash: typeof data === "number" ? data : Number(data ?? 0),
      source: "supabase",
      message: "Angka kas harapan diambil dari database.",
    };
  } catch (error) {
    return {
      ok: false,
      expectedSalesCash: null,
      source: "local",
      message:
        error instanceof Error ? error.message : "Gagal mengambil angka kas.",
    };
  }
}

export type ReconciliationResult =
  | {
      ok: true;
      isDemo: boolean;
      discrepancyAmount: number;
      expectedDrawer: number;
      message: string;
    }
  | ActionFailure;

/** Cash drawer handover: records opening float, physical count and variance. */
export async function submitCashReconciliationAction(input: {
  branchId: string;
  openingAmount: number;
  actualPhysicalAmount: number;
  notes: string;
  shiftDate: string;
  localExpectedSalesCash: number;
}): Promise<ReconciliationResult> {
  if (input.openingAmount < 0 || input.actualPhysicalAmount < 0) {
    return { ok: false, message: "Nominal kas tidak boleh negatif." };
  }

  // Recompute server-side rather than trusting the client's arithmetic.
  const expected = await fetchExpectedCashAction({
    branchId: input.branchId,
    shiftDate: input.shiftDate,
  });

  const expectedSalesCash =
    expected.expectedSalesCash ?? input.localExpectedSalesCash;

  const expectedDrawer = Math.round(input.openingAmount + expectedSalesCash);
  const discrepancyAmount = Math.round(
    input.actualPhysicalAmount - expectedDrawer,
  );

  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemo: true,
      expectedDrawer,
      discrepancyAmount,
      message: "Mode demo: rekonsiliasi tidak dikirim ke database.",
    };
  }

  if (!hasServiceRoleKey()) {
    return {
      ok: false,
      message: "Rekonsiliasi memerlukan SUPABASE_SERVICE_ROLE_KEY di server.",
    };
  }

  const session = await getSessionContext();

  if (!session) {
    return { ok: false, message: "Sesi staff tidak ditemukan. Silakan login ulang." };
  }

  if (session.user.role !== "SUPER_ADMIN" && session.user.branchId !== input.branchId) {
    return { ok: false, message: "Anda hanya dapat merekonsiliasi cabang sendiri." };
  }

  try {
    const admin = createSupabaseServiceClient();
    const { error } = await admin.from("cash_reconciliations").insert({
      branch_id: input.branchId,
      cashier_id: session.user.id,
      opening_amount: input.openingAmount,
      system_expected_amount: expectedDrawer,
      actual_physical_amount: input.actualPhysicalAmount,
      discrepancy_amount: discrepancyAmount,
      notes: input.notes || null,
      shift_date: input.shiftDate,
    });

    if (error) {
      return { ok: false, message: `Gagal menyimpan rekonsiliasi: ${error.message}` };
    }

    await admin.rpc("log_audit", {
      p_user_id: session.user.id,
      p_branch_id: input.branchId,
      p_action: discrepancyAmount === 0 ? "CASH_RECONCILIATION_BALANCED" : "CASH_RECONCILIATION_VARIANCE",
      p_entity_name: "cash_reconciliations",
      p_entity_id: input.shiftDate,
      p_details: {
        opening_amount: input.openingAmount,
        expected_drawer: expectedDrawer,
        actual_physical_amount: input.actualPhysicalAmount,
        discrepancy_amount: discrepancyAmount,
        notes: input.notes || null,
      },
    });

    return {
      ok: true,
      isDemo: false,
      expectedDrawer,
      discrepancyAmount,
      message:
        discrepancyAmount === 0
          ? "Kas seimbang. Handover tercatat."
          : `Selisih Rp ${Math.abs(discrepancyAmount).toLocaleString("id-ID")} tercatat.`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Gagal menyimpan rekonsiliasi.",
    };
  }
}
