import type { Metadata } from "next";

import {
  fetchBarberMonthAction,
  fetchCommissionTiersAction,
} from "@/app/(dashboard)/hrm/actions";
import { BarberPortalShell } from "@/components/barber/barber-portal-shell";
import { getSessionContext } from "@/lib/auth/session";
import { monthLabelOf } from "@/lib/hrm/period";
import { branches as demoBranches } from "@/lib/mock-data";
import { DEMO_BARBERS } from "@/lib/pos/demo-catalog";
import { tryCreateSupabaseServerClient } from "@/lib/supabase/server";
import type { DataSource } from "@/lib/types/workspace";

export const metadata: Metadata = {
  title: "Portal Barber",
  description:
    "Portal self-service barber untuk mobile: tracker komisi progresif real-time, catatan dan foto gaya rambut pelanggan, absensi GPS selfie, serta pengajuan cuti dan tukar shift.",
};

interface BarberRow {
  id: string;
  full_name: string;
}

/** Colleagues of the active branch, used as shift-swap candidates. */
async function loadTeammates(
  branchId: string,
  excludeId: string,
): Promise<{ id: string; name: string }[]> {
  const supabase = tryCreateSupabaseServerClient();

  const fromRows = (rows: { id: string; name: string }[]) =>
    rows.filter((row) => row.id !== excludeId);

  if (!supabase || !branchId) {
    return fromRows(
      DEMO_BARBERS.map((barber) => ({ id: barber.id, name: barber.name })),
    );
  }

  try {
    const { data } = await supabase
      .from("users")
      .select("id, full_name")
      .eq("role", "BARBER")
      .eq("is_active", true)
      .eq("branch_id", branchId);

    const rows = ((data ?? []) as BarberRow[]).map((row) => ({
      id: row.id,
      name: row.full_name,
    }));

    if (rows.length === 0) {
      return fromRows(
        DEMO_BARBERS.map((barber) => ({ id: barber.id, name: barber.name })),
      );
    }

    return fromRows(rows);
  } catch {
    return fromRows(
      DEMO_BARBERS.map((barber) => ({ id: barber.id, name: barber.name })),
    );
  }
}

/**
 * Barber Self-Service Portal.
 *
 * In demo mode the persona is a real member of the demo POS roster rather than
 * the manager fixture, so the commission tracker actually aggregates any sale
 * rung up in `/pos` against that barber — the tracker is not a mock-up.
 */
export default async function BarberPortalPage() {
  const session = await getSessionContext();

  const fallbackBranch = demoBranches[0];
  const activeBranch =
    session?.branches.find((branch) => branch.id === session.user.branchId) ??
    session?.branches[0] ??
    fallbackBranch;

  const mode: DataSource = session ? "supabase" : "demo";

  const barberId = session?.user.id ?? DEMO_BARBERS[0].id;
  const barberName = session?.user.name ?? DEMO_BARBERS[0].name;

  const [tiersResult, monthResult, teammates] = await Promise.all([
    fetchCommissionTiersAction(),
    fetchBarberMonthAction({ barberId }),
    loadTeammates(activeBranch.id, barberId),
  ]);

  return (
    <div className="w-full min-h-screen bg-background p-4 sm:p-6 space-y-4 pb-28 overflow-x-hidden">
      <BarberPortalShell
        barberId={barberId}
        barberName={barberName}
        branchId={activeBranch.id}
        branchName={activeBranch.name}
        branchAddress={activeBranch.address}
        target={{
          latitude: activeBranch.latitude,
          longitude: activeBranch.longitude,
          radiusMeters: activeBranch.radiusMeters,
        }}
        mode={mode}
        teammates={teammates}
        initialTiers={tiersResult.tiers}
        initialSummary={monthResult.summary}
        initialMonthLabel={monthResult.monthLabel || monthLabelOf()}
      />

      <p className="mx-auto max-w-md text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {session
          ? `Masuk sebagai ${session.user.name} · ${session.user.roleLabel}.`
          : `Mode demo memakai persona ${DEMO_BARBERS[0].name}, salah satu barber di roster POS — transaksi yang Anda buat di kasir akan langsung terhitung sebagai komisi.`}{" "}
        Absensi, catatan, dan pengajuan tetap tersimpan di perangkat meski
        backend belum terhubung.
      </p>
    </div>
  );
}
