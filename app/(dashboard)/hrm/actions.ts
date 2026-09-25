"use server";

import { getSessionContext } from "@/lib/auth/session";
import { ATTENDANCE_BUCKET } from "@/lib/hrm/buckets";
import { DEMO_COMMISSION_TIERS, buildDailySeries } from "@/lib/hrm/commission";
import { monthBounds, monthLabelOf } from "@/lib/hrm/period";
import type {
  AttendanceKind,
  AttendanceStatus,
  BarberMonthlySummary,
  CommissionTier,
  TeamAttendanceRow,
} from "@/lib/hrm/types";
import { barbers as demoBarbers } from "@/lib/mock-data";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";

/**
 * HRM server actions.
 *
 * Note on writes: clock-in/out, leave requests and haircut notes are *not*
 * written through actions. They go to the Dexie queue first and are flushed by
 * `lib/hrm/sync.ts`, because a barber clocks in from a phone inside a
 * concrete-and-steel mall where the network comes and goes. An action here
 * would fail exactly when the feature matters most.
 *
 * What lives here is the opposite: reads that need the database's own view
 * (team attendance, month-to-date commission) and the audit trail, which must
 * be written server-side to be trustworthy.
 *
 * Every function degrades to a labelled demo result instead of throwing, so
 * the screens stay explorable with no backend. Live queries are colocated in
 * this module rather than wrapped in an extra layer: `/hrm` owns the domain and
 * `/barber-portal` imports from here.
 */

const SIGNED_URL_TTL_SECONDS = 3600;

// ── Attendance audit trail ──────────────────────────────────────────────────

export interface AttendanceAuditInput {
  branchId: string;
  kind: AttendanceKind;
  status: AttendanceStatus;
  distanceMeters: number;
  accuracyMeters: number;
  isWithinRadius: boolean;
  /** Staff ticked the "continue anyway" box on an unverified position. */
  outOfRangeOverride: boolean;
  capturedAt: string;
}

export interface AttendanceAuditResult {
  ok: boolean;
  isDemo: boolean;
  message: string;
}

/**
 * Records a clock event in `audit_logs`.
 *
 * The geofence verdict written to `attendances` is authoritative (a database
 * trigger recomputes it), but the audit row is what makes an override visible
 * to an auditor later, so it records the raw client reading alongside the
 * verdict.
 */
export async function logAttendanceAuditAction(
  input: AttendanceAuditInput,
): Promise<AttendanceAuditResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemo: true,
      message: "Mode demo: jejak audit absensi tidak dikirim ke server.",
    };
  }

  if (!hasServiceRoleKey()) {
    return {
      ok: false,
      isDemo: false,
      message: "Jejak audit memerlukan SUPABASE_SERVICE_ROLE_KEY di server.",
    };
  }

  const session = await getSessionContext();

  if (!session) {
    return {
      ok: false,
      isDemo: false,
      message: "Sesi staff tidak ditemukan; absensi tetap tersimpan di perangkat.",
    };
  }

  try {
    const admin = createSupabaseServiceClient();

    const { error } = await admin.rpc("log_audit", {
      p_user_id: session.user.id,
      p_branch_id: input.branchId,
      p_action:
        input.kind === "CLOCK_IN" ? "ATTENDANCE_CLOCK_IN" : "ATTENDANCE_CLOCK_OUT",
      p_entity_name: "attendances",
      p_entity_id: input.capturedAt,
      p_details: {
        kind: input.kind,
        assessed_status: input.status,
        distance_meters: input.distanceMeters,
        accuracy_meters: input.accuracyMeters,
        is_within_radius: input.isWithinRadius,
        out_of_range_override: input.outOfRangeOverride,
      },
    });

    if (error) {
      return { ok: false, isDemo: false, message: error.message };
    }

    return { ok: true, isDemo: false, message: "Jejak audit absensi tercatat." };
  } catch (error) {
    return {
      ok: false,
      isDemo: false,
      message:
        error instanceof Error ? error.message : "Gagal menulis jejak audit.",
    };
  }
}

// ── Team attendance ─────────────────────────────────────────────────────────

export interface TeamAttendanceResult {
  ok: boolean;
  isDemo: boolean;
  rows: TeamAttendanceRow[];
  message: string;
}

interface AttendanceQueryRow {
  id: string;
  user_id: string;
  clock_in: string;
  clock_out: string | null;
  status: string;
  is_within_radius: boolean;
  distance_meters: number | string | null;
  selfie_url: string | null;
  clock_out_selfie_url: string | null;
  users: { full_name: string } | null;
}

/** Local timestamp today at `hh:mm`, so demo rows look like a real roster. */
function atLocalTime(hours: number, minutes: number): string {
  const date = new Date();

  date.setHours(hours, minutes, 0, 0);

  return date.toISOString();
}

/** Roster fixture for demo mode, scoped to the branch in view. */
function buildDemoTeamRows(branchId: string): TeamAttendanceRow[] {
  const roster = demoBarbers.filter((barber) => barber.branchId === branchId);
  const crew = roster.length > 0 ? roster : demoBarbers.slice(0, 3);

  return crew.map((barber, index) => ({
    id: `demo-att-${barber.id}`,
    userId: barber.id,
    userName: barber.name,
    clockIn: atLocalTime(8, 45 + index * 7),
    clockOut: index === 0 ? atLocalTime(17, 5) : null,
    status: index === 2 ? "OUT_OF_RANGE" : "PRESENT",
    isWithinRadius: index !== 2,
    distanceMeters: index === 2 ? 340 : 12 + index * 9,
    selfieUrl: null,
  }));
}

/**
 * Today's attendance for a branch, straight from the database.
 *
 * Demo mode returns a labelled roster fixture so the manager screen is
 * reviewable; `isDemo` drives the "Mode demo" badge and nothing here is ever
 * presented as a real clock-in.
 */
export async function fetchTeamAttendanceAction(input: {
  branchId: string;
  /** Local day key, `YYYY-MM-DD`. */
  date: string;
}): Promise<TeamAttendanceResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemo: true,
      rows: buildDemoTeamRows(input.branchId),
      message: "Mode demo: daftar tim memakai data contoh.",
    };
  }

  if (!input.branchId) {
    return {
      ok: true,
      isDemo: false,
      rows: [],
      message: "Pilih cabang untuk melihat absensi tim.",
    };
  }

  try {
    const supabase = createSupabaseServerClient();

    // `input.date` is the *viewer's* local day — the branch's day — so the
    // caller computes it and this only converts those local bounds to the UTC
    // instants PostgREST can compare against a timestamptz.
    const dayStart = new Date(`${input.date}T00:00:00`);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const { data, error } = await supabase
      .from("attendances")
      .select(
        "id, user_id, clock_in, clock_out, status, is_within_radius, distance_meters, selfie_url, clock_out_selfie_url, users(full_name)",
      )
      .eq("branch_id", input.branchId)
      .gte("clock_in", dayStart.toISOString())
      .lt("clock_in", dayEnd.toISOString())
      .order("clock_in", { ascending: false })
      .returns<AttendanceQueryRow[]>();

    if (error) {
      return {
        ok: false,
        isDemo: false,
        rows: [],
        message: `Gagal memuat absensi tim: ${error.message}`,
      };
    }

    const records = data ?? [];
    const signedUrls = await signSelfiePaths(
      supabase,
      records
        .map((record) => record.clock_out_selfie_url ?? record.selfie_url)
        .filter((path): path is string => Boolean(path)),
    );

    const rows: TeamAttendanceRow[] = records.map((record) => {
      const path = record.clock_out_selfie_url ?? record.selfie_url;

      return {
        id: record.id,
        userId: record.user_id,
        userName: record.users?.full_name ?? "Staf",
        clockIn: record.clock_in,
        clockOut: record.clock_out,
        status: record.status,
        isWithinRadius: record.is_within_radius,
        distanceMeters:
          record.distance_meters === null ? null : Number(record.distance_meters),
        selfieUrl: path ? (signedUrls.get(path) ?? null) : null,
      };
    });

    return {
      ok: true,
      isDemo: false,
      rows,
      message:
        rows.length === 0
          ? "Belum ada absensi hari ini di cabang ini."
          : `${rows.length} absensi hari ini.`,
    };
  } catch (error) {
    return {
      ok: false,
      isDemo: false,
      rows: [],
      message:
        error instanceof Error ? error.message : "Gagal memuat absensi tim.",
    };
  }
}

/**
 * Batch-signs private selfie paths.
 *
 * A missing URL is not an error: the storage read policy is branch-scoped, so
 * a path the viewer may not read simply comes back without a signed URL and the
 * row falls back to a text badge.
 */
async function signSelfiePaths(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  paths: string[],
): Promise<Map<string, string>> {
  const unique = [...new Set(paths)];

  if (unique.length === 0) return new Map();

  try {
    const { data, error } = await supabase.storage
      .from(ATTENDANCE_BUCKET)
      .createSignedUrls(unique, SIGNED_URL_TTL_SECONDS);

    if (error || !data) return new Map();

    const signed = new Map<string, string>();

    for (const item of data) {
      if (item.path && item.signedUrl) {
        signed.set(item.path, item.signedUrl);
      }
    }

    return signed;
  } catch {
    return new Map();
  }
}

// ── Progressive commission tracker ──────────────────────────────────────────

export interface CommissionTiersResult {
  ok: boolean;
  isDemo: boolean;
  tiers: CommissionTier[];
  message: string;
}

interface CommissionTierRow {
  id: string;
  name: string;
  min_revenue: number | string;
  max_revenue: number | string | null;
  commission_percentage: number | string;
  bonus_amount: number | string;
}

/** Commission bands from the database, or the seeded fixture in demo mode. */
export async function fetchCommissionTiersAction(): Promise<CommissionTiersResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemo: true,
      tiers: DEMO_COMMISSION_TIERS,
      message: "Mode demo: tier komisi memakai aturan contoh.",
    };
  }

  try {
    const supabase = createSupabaseServerClient();

    const { data, error } = await supabase
      .from("commission_tiers")
      .select(
        "id, name, min_revenue, max_revenue, commission_percentage, bonus_amount",
      )
      .eq("role", "BARBER")
      .order("min_revenue", { ascending: true })
      .returns<CommissionTierRow[]>();

    if (error || !data || data.length === 0) {
      return {
        ok: true,
        isDemo: true,
        tiers: DEMO_COMMISSION_TIERS,
        message: `Mode demo: ${error?.message ?? "tabel commission_tiers kosong."}`,
      };
    }

    return {
      ok: true,
      isDemo: false,
      tiers: data.map((row) => ({
        id: row.id,
        name: row.name,
        minRevenue: Number(row.min_revenue),
        maxRevenue: row.max_revenue === null ? null : Number(row.max_revenue),
        commissionPercentage: Number(row.commission_percentage),
        bonusAmount: Number(row.bonus_amount),
      })),
      message: `${data.length} tier komisi aktif.`,
    };
  } catch (error) {
    return {
      ok: true,
      isDemo: true,
      tiers: DEMO_COMMISSION_TIERS,
      message:
        error instanceof Error
          ? `Mode demo: ${error.message}`
          : "Mode demo: tier komisi memakai aturan contoh.",
    };
  }
}

export interface BarberMonthResult {
  ok: boolean;
  isDemo: boolean;
  /** `null` means "no database answer" — the caller uses the local queue. */
  summary: BarberMonthlySummary | null;
  monthLabel: string;
  message: string;
}

interface MonthTransactionRow {
  id: string;
  created_at: string;
  transaction_items: {
    price: number | string;
    quantity: number;
    commission_amount: number | string;
    products: { type: string } | null;
  }[];
}

/**
 * Month-to-date revenue, commission and daily series for one barber.
 *
 * Returns `summary: null` (not an error) whenever the database cannot answer,
 * which is the signal for the tracker to fall back to the barber's own device
 * queue. That keeps the portal correct on an aeroplane and on a vanilla
 * checkout alike.
 */
export async function fetchBarberMonthAction(input: {
  barberId: string;
  /** ISO date inside the month to report; defaults to the current month. */
  month?: string;
}): Promise<BarberMonthResult> {
  const monthDate = input.month ? new Date(input.month) : new Date();
  const label = monthLabelOf(monthDate);

  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemo: true,
      summary: null,
      monthLabel: label,
      message: "Mode demo: capaian dihitung dari transaksi di perangkat.",
    };
  }

  if (!input.barberId) {
    return {
      ok: true,
      isDemo: false,
      summary: null,
      monthLabel: label,
      message: "Barber belum dipilih.",
    };
  }

  const bounds = monthBounds(monthDate);

  try {
    const supabase = createSupabaseServerClient();

    const { data, error } = await supabase
      .from("transactions")
      .select(
        "id, created_at, transaction_items!inner(price, quantity, commission_amount, products(type))",
      )
      .eq("status", "COMPLETED")
      .eq("transaction_items.barber_id", input.barberId)
      .gte("created_at", bounds.startIso)
      .lt("created_at", bounds.endIso)
      .returns<MonthTransactionRow[]>();

    if (error) {
      return {
        ok: false,
        isDemo: false,
        summary: null,
        monthLabel: label,
        message: `Capaian server tidak tersedia (${error.message}); memakai data perangkat.`,
      };
    }

    let revenue = 0;
    let commission = 0;
    let services = 0;
    const transactionIds = new Set<string>();
    const seriesRows: { createdAt: string; revenue: number }[] = [];

    for (const transaction of data ?? []) {
      let touched = false;

      for (const item of transaction.transaction_items ?? []) {
        const lineRevenue = Number(item.price) * item.quantity;

        revenue += lineRevenue;
        commission += Number(item.commission_amount);
        if (item.products?.type === "SERVICE") services += item.quantity;
        seriesRows.push({ createdAt: transaction.created_at, revenue: lineRevenue });
        touched = true;
      }

      if (touched) transactionIds.add(transaction.id);
    }

    return {
      ok: true,
      isDemo: false,
      summary: {
        revenue: Math.round(revenue),
        commission: Math.round(commission),
        transactions: transactionIds.size,
        services,
        // Ratings live in `customer_ratings` and are reported by the QA module.
        averageRating: null,
        dailySeries: buildDailySeries(seriesRows, monthDate),
      },
      monthLabel: label,
      message: "Capaian diambil dari database.",
    };
  } catch (error) {
    return {
      ok: false,
      isDemo: false,
      summary: null,
      monthLabel: label,
      message:
        error instanceof Error
          ? `${error.message} Memakai data perangkat.`
          : "Memakai data perangkat.",
    };
  }
}
