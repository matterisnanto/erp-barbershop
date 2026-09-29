import type { Metadata } from "next";
import { ArrowRightLeft, PackageCheck, ShieldCheck, Truck } from "lucide-react";

import { fetchTransfersWorkspaceAction } from "@/app/(dashboard)/supply-chain/actions";
import { StockTransferConsole } from "@/components/supply-chain/stock-transfer-console";
import { Badge } from "@/components/ui/badge";
import { getSessionContext } from "@/lib/auth/session";
import { DEMO_INVENTORY, DEMO_STOCK_TRANSFERS } from "@/lib/supply-chain/demo";
import { branches as demoBranches } from "@/lib/mock-data";
import type { DataSource } from "@/lib/types/workspace";

export const metadata: Metadata = {
  title: "Transfer Stok Antar-Cabang",
  description:
    "Alur persetujuan transfer barang antar-cabang (Pending → Approved → Shipped → Received) dengan mutasi stok otomatis pada tiap langkah.",
};

/**
 * Inter-branch stock transfers.
 *
 * The pipeline exists because the stock must move in two halves: the source is
 * debited when the goods are shipped, the target credited when they arrive. In
 * between the units belong to neither branch, which is what keeps two branches
 * from both counting the same box.
 */
export default async function StockTransferPage() {
  const session = await getSessionContext();

  const fallbackBranch = demoBranches[0];
  const activeBranch =
    session?.branches.find((branch) => branch.id === session.user.branchId) ??
    session?.branches[0] ??
    fallbackBranch;

  const mode: DataSource = session ? "supabase" : "demo";

  const result = await fetchTransfersWorkspaceAction({
    branchId: activeBranch.id,
  });

  const live = result.ok && !result.isDemo ? result : null;

  // Live rows carry branch ids only, so the console resolves names itself.
  const targets = session
    ? session.branches
        .filter((branch) => branch.id !== activeBranch.id)
        .map((branch) => ({
          id: branch.id,
          name: branch.name,
          city: branch.city,
        }))
    : demoBranches
        .filter((branch) => branch.id !== activeBranch.id)
        .map((branch) => ({
          id: branch.id,
          name: branch.name,
          city: branch.city,
        }));

  const transfers = live?.transfers ?? DEMO_STOCK_TRANSFERS;
  const inventory = live?.inventory ?? DEMO_INVENTORY;

  return (
    <div className="space-y-3 sm:space-y-5">
      <section className="glass-card relative overflow-hidden p-6">
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <ArrowRightLeft className="h-3 w-3" />
              Transfer Antar-Cabang
            </Badge>
            <Badge variant="glass">
              <Truck className="h-3 w-3" />
              Mutasi stok otomatis
            </Badge>
            <Badge variant={mode === "supabase" ? "success" : "warning"}>
              <ShieldCheck className="h-3 w-3" />
              {mode === "supabase"
                ? "Alur divalidasi server"
                : "Mode demo · tanpa backend"}
            </Badge>
          </div>

          <h2 className="text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Alur Persetujuan Transfer Stok
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Pending → Approved → Shipped → Received. Setiap langkah dijalankan
            server: stok cabang asal dipotong saat <strong>Shipped</strong> dan
            stok cabang tujuan bertambah saat <strong>Received</strong>. Karena
            mutasi terjadi di database, kegagalan karena stok tidak cukup
            benar-benar menghentikan pengiriman — bukan sekadar angka minus di
            layar.
          </p>
        </div>

        <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
      </section>

      <section className="glass-card flex items-start gap-3 p-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-400/15">
          <PackageCheck className="h-5 w-5 text-cyan-700 dark:text-cyan-300" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Kenapa stok baru berpindah di dua langkah terpisah
          </p>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Barang yang sedang di jalan tidak boleh dihitung oleh cabang mana
            pun — kalau cabang asal langsung memotong dan tujuan langsung
            menambah saat disetujui, kedua cabang akan mengklaim kotak yang sama
            selama pengiriman. Terpisah juga berarti kekurangan stok pada cabang
            tujuan terdeteksi lebih awal, sementara kekurangan pada cabang asal
            menghentikan pengiriman di detik terakhir sebelum barang keluar
            gudang.
          </p>
        </div>
      </section>

      <StockTransferConsole
        sourceBranchId={activeBranch.id}
        sourceBranchName={activeBranch.name}
        mode={mode}
        targets={targets}
        initialTransfers={transfers}
        initialInventory={inventory}
      />

      {!live && result.ok === false ? (
        <p className="text-[11px] leading-relaxed text-red-600 dark:text-red-300">
          Gagal memuat transfer stok: {result.message} — data contoh dipakai.
        </p>
      ) : null}
    </div>
  );
}
