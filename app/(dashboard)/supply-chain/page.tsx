import type { Metadata } from "next";
import { Bot, FileWarning, ShoppingCart, Warehouse } from "lucide-react";

import { fetchPurchasingOverviewAction } from "@/app/(dashboard)/supply-chain/actions";
import { PurchasingConsole } from "@/components/supply-chain/purchasing-console";
import { Badge } from "@/components/ui/badge";
import { getSessionContext } from "@/lib/auth/session";
import {
  DEMO_INVENTORY,
  DEMO_PURCHASE_ORDERS,
  DEMO_VENDORS,
  demoReorderCandidates,
} from "@/lib/supply-chain/demo";
import { branches as demoBranches } from "@/lib/mock-data";
import type { DataSource } from "@/lib/types/workspace";

export const metadata: Metadata = {
  title: "Purchasing & Auto-Reorder",
  description:
    "Purchase Order ke supplier dengan Auto-Reorder Point: stok yang menyentuh min_stock_alert otomatis dibuatkan Draft PO per vendor.",
};

/** Products already on an open PO must not be ordered a second time. */
const OPEN_PO_STATUSES = new Set(["DRAFT", "ORDERED", "PARTIALLY_RECEIVED"]);

/**
 * Purchasing & Auto-Reorder Point.
 *
 * The page resolves the branch and its vendor/inventory/PO snapshot. Demo mode
 * is the page's responsibility rather than the server action's, because the
 * fixture set and the live query shape differ — the action returns empty, and
 * this page substitutes fixtures that make every branch of the logic visible
 * (one product groupable by vendor, one with no vendor mapped, two already
 * covered by an open PO).
 */
export default async function SupplyChainPage() {
  const session = await getSessionContext();

  const fallbackBranch = demoBranches[0];
  const activeBranch =
    session?.branches.find((branch) => branch.id === session.user.branchId) ??
    session?.branches[0] ??
    fallbackBranch;

  const mode: DataSource = session ? "supabase" : "demo";

  const result = await fetchPurchasingOverviewAction({
    branchId: activeBranch.id,
  });

  const live = result.ok && !result.isDemo ? result : null;

  const inventory = live?.inventory ?? DEMO_INVENTORY;
  const orders = live?.purchaseOrders ?? DEMO_PURCHASE_ORDERS;
  const vendors = live?.vendors ?? DEMO_VENDORS;

  const candidates =
    live?.reorderCandidates ??
    demoReorderCandidates(
      DEMO_INVENTORY,
      new Set(
        DEMO_PURCHASE_ORDERS.filter((order) =>
          OPEN_PO_STATUSES.has(order.status),
        ).flatMap((order) => order.lines.map((line) => line.productId)),
      ),
    );

  return (
    <div className="space-y-3 sm:space-y-5">
      <section className="glass-card relative overflow-hidden p-4 sm:p-6">
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Badge variant="cyan">
              <ShoppingCart className="h-3 w-3" />
              Purchasing
            </Badge>
            <Badge variant="glass">
              <Bot className="h-3 w-3" />
              Auto-Reorder Point
            </Badge>
            <Badge variant={mode === "supabase" ? "success" : "warning"}>
              <Warehouse className="h-3 w-3" />
              {mode === "supabase"
                ? "Nomor PO dibuat server"
                : "Mode demo · tanpa backend"}
            </Badge>
          </div>

          <h2 className="text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Purchasing &amp; Purchase Order Otomatis
          </h2>
          <p className="max-w-3xl text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Begitu stok cabang menyentuh{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 text-[10px] sm:text-[11px]">
              min_stock_alert
            </code>
            , sistem mengelompokkan barang per vendor dan menyiapkan Draft PO
            sampai kembali mendekati{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 text-[10px] sm:text-[11px]">
              max_stock_target
            </code>
            . Titik pesan ulang dipicu dari dua arah: penjualan di kasir (yang
            memotong stok otomatis) dan tombol di halaman ini. Barang yang sudah
            berada di PO terbuka tidak akan dipesan dua kali.
          </p>
        </div>

        <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
      </section>

      <section className="glass-card flex items-start gap-3 p-3 sm:p-4">
        <span className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-xl border border-amber-400/30 bg-amber-400/15">
          <FileWarning className="h-4 w-4 sm:h-5 sm:w-5 text-amber-700 dark:text-amber-200" />
        </span>
        <div className="space-y-1">
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
            Draft PO belum menambah stok
          </p>
          <p className="text-[11px] sm:text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Memesan barang tidak sama dengan menerimanya. Stok cabang baru
            bertambah saat penerimaan dicatat lewat{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 text-[10px] sm:text-[11px]">
              receive_purchase_order()
            </code>
            , sehingga pesanan yang masih di jalan tidak pernah membuat angka
            persediaan terlihat lebih baik dari kenyataan.
          </p>
        </div>
      </section>

      <PurchasingConsole
        branchId={activeBranch.id}
        branchName={activeBranch.name}
        mode={mode}
        initialVendors={vendors}
        initialInventory={inventory}
        initialOrders={orders}
        initialCandidates={candidates}
      />

      {!live && result.ok === false ? (
        <p className="text-[11px] leading-relaxed text-red-600 dark:text-red-300">
          Gagal memuat data purchasing: {result.message} — data contoh dipakai.
        </p>
      ) : null}
    </div>
  );
}
