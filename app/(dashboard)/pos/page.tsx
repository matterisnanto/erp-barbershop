import type { Metadata } from "next";

import { PosTerminal } from "@/components/pos/pos-terminal";
import { getSessionContext } from "@/lib/auth/session";
import { branches as demoBranches, currentUser } from "@/lib/mock-data";
import { DEMO_BARBERS } from "@/lib/pos/demo-catalog";
import type { PosBarber } from "@/lib/pos/types";
import { tryCreateSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "POS Kasir Offline-First",
  description:
    "Kasir cepat BarberX: grid produk, keranjang dengan PB1 dan komisi barber, pembayaran split, serta antrean transaksi offline di perangkat.",
};

interface BarberRow {
  id: string;
  full_name: string;
}

/** Barbers of the active branch; falls back to the demo roster. */
async function loadBarbers(branchId: string): Promise<PosBarber[]> {
  const supabase = tryCreateSupabaseServerClient();

  if (!supabase || !branchId) return DEMO_BARBERS;

  try {
    const { data } = await supabase
      .from("users")
      .select("id, full_name")
      .eq("role", "BARBER")
      .eq("is_active", true)
      .eq("branch_id", branchId);

    const rows = (data ?? []) as BarberRow[];

    if (rows.length === 0) return DEMO_BARBERS;

    return rows.map((row) => ({
      id: row.id,
      name: row.full_name,
      specialty: "Barber",
    }));
  } catch {
    return DEMO_BARBERS;
  }
}

export default async function PosPage() {
  const session = await getSessionContext();
  const fallbackBranch = demoBranches[0];

  const activeBranch =
    session?.branches.find((branch) => branch.id === session.user.branchId) ??
    session?.branches[0];

  const branchId = activeBranch?.id ?? fallbackBranch.id;
  const barbers = await loadBarbers(branchId);

  return (
    <PosTerminal
      branchId={branchId}
      branchName={activeBranch?.name ?? fallbackBranch.name}
      branchAddress={activeBranch?.address ?? fallbackBranch.address}
      branchPhone={activeBranch?.phone ?? fallbackBranch.phone}
      cashierId={session?.user.id ?? currentUser.id}
      cashierName={session?.user.name ?? currentUser.name}
      mode={session ? "supabase" : "demo"}
      barbers={barbers}
    />
  );
}
