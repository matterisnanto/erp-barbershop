import type { Metadata } from "next";
import { BookOpenCheck, PackageMinus, Scale, ShieldCheck } from "lucide-react";

import { fetchReturnsWorkspaceAction } from "@/app/(dashboard)/supply-chain/actions";
import { ReturnsConsole } from "@/components/supply-chain/returns-console";
import { Badge } from "@/components/ui/badge";
import { getSessionContext } from "@/lib/auth/session";
import {
  DEMO_PURCHASE_ORDERS,
  DEMO_PURCHASE_RETURNS,
} from "@/lib/supply-chain/demo";
import { branches as demoBranches, currentUser } from "@/lib/mock-data";
import type { DataSource } from "@/lib/types/workspace";

export const metadata: Metadata = {
  title: "Retur Pembelian (RTV)",
  description:
    "Retur pembelian / Return to Vendor: pengajuan barang cacat berdasarkan PO, unggah foto bukti, pemotongan stok otomatis, nota debet, dan jurnal Debit Utang Usaha / Kredit Persediaan.",
};

/** Only delivered POs can be returned against. */
const RETURNABLE_ORDER_STATUSES = new Set(["RECEIVED", "PARTIALLY_RECEIVED"]);

/**
 * Return to Vendor desk.
 *
 * The accounting side is the reason this screen exists: approving a return
 * issues a debit note and posts Debit Utang Usaha / Kredit Persediaan in one
 * transaction, and a manager should see that entry before they create it. In
 * demo mode the fixtures include one return awaiting approval and one already
 * approved with its debit note number, so both states are visible.
 */
export default async function PurchaseReturnsPage() {
  const session = await getSessionContext();

  const fallbackBranch = demoBranches[0];
  const activeBranch =
    session?.branches.find((branch) => branch.id === session.user.branchId) ??
    session?.branches[0] ??
    fallbackBranch;

  const mode: DataSource = session ? "supabase" : "demo";
  const userId = session?.user.id ?? currentUser.id;

  const result = await fetchReturnsWorkspaceAction({
    branchId: activeBranch.id,
  });

  const live = result.ok && !result.isDemo ? result : null;

  const returns = live?.returns ?? DEMO_PURCHASE_RETURNS;
  const receivedOrders =
    live?.receivedOrders ??
    DEMO_PURCHASE_ORDERS.filter((order) =>
      RETURNABLE_ORDER_STATUSES.has(order.status),
    );

  return (
    <div className="space-y-3 sm:space-y-5">
      <section className="glass-card relative overflow-hidden p-4 sm:p-6">
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Badge variant="cyan">
              <PackageMinus className="h-3 w-3" />
              Return to Vendor
            </Badge>
            <Badge variant="glass">
              <BookOpenCheck className="h-3 w-3" />
              Nota debet &amp; jurnal otomatis
            </Badge>
            <Badge variant={mode === "supabase" ? "success" : "warning"}>
              <ShieldCheck className="h-3 w-3" />
              {mode === "supabase"
                ? "Persetujuan diproses server"
                : "Mode demo · tanpa backend"}
            </Badge>
          </div>

          <h2 className="text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Retur Pembelian Barang Cacat / Salah Kirim
          </h2>
          <p className="max-w-3xl text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Retur diajukan berdasarkan PO yang sudah diterima, dengan foto bukti
            fisik barang sebagai syarat wajib. Saat manager menyetujui, sistem
            memotong stok cabang, menerbitkan nomor nota debet, dan memposting
            jurnal otomatis:{" "}
            <strong>Debit Utang Usaha</strong>, <strong>Kredit Persediaan</strong>{" "}
            — dipisah antara akun retail dan consumable agar kedua saldo tidak
            salah saji.
          </p>
        </div>

        <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
      </section>

      <section className="glass-card grid gap-3 p-3.5 sm:p-4 sm:grid-cols-3">
        <div className="flex items-start gap-2.5 sm:gap-3">
          <span className="grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-400/15">
            <Scale className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-cyan-700 dark:text-cyan-300" />
          </span>
          <div className="space-y-1">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-900 dark:text-white">
              Jurnal tampil sebelum diposting
            </p>
            <p className="text-[10px] sm:text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              Debit dan kredit ditampilkan sebelum persetujuan, lalu dibaca
              kembali dari{" "}
              <code className="rounded bg-white/10 px-1 py-0.5 text-[9px] sm:text-[10px]">
                journal_entries
              </code>{" "}
              setelah diposting — bukan dihitung ulang di browser.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 sm:gap-3">
          <span className="grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-400/15">
            <BookOpenCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-cyan-700 dark:text-cyan-300" />
          </span>
          <div className="space-y-1">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-900 dark:text-white">
              Jumlah dibatasi sisa yang dapat diretur
            </p>
            <p className="text-[10px] sm:text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              Barang yang sudah pernah diretur tidak bisa diretur dua kali.
              Angka pembatas dihitung ulang di database saat disubmit, jadi
              form tidak dapat melebihi sisa walaupun diubah manual.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 sm:gap-3">
          <span className="grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-xl border border-amber-400/30 bg-amber-400/15">
            <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-700 dark:text-amber-200" />
          </span>
          <div className="space-y-1">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-900 dark:text-white">
              Tidak diantrikan offline
            </p>
            <p className="text-[10px] sm:text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              Berbeda dari penjualan kasir, persetujuan retur tidak disimpan di
              IndexedDB: satu nomor nota debet harus terbit tepat sekali, dan dua
              perangkat yang mengulang persetujuan yang sama akan menghasilkan
              dua dokumen.
            </p>
          </div>
        </div>
      </section>

      <ReturnsConsole
        branchId={activeBranch.id}
        branchName={activeBranch.name}
        userId={userId}
        mode={mode}
        initialReturns={returns}
        initialOrders={receivedOrders}
      />

      {!live && result.ok === false ? (
        <p className="text-[11px] leading-relaxed text-red-600 dark:text-red-300">
          Gagal memuat data retur: {result.message} — data contoh dipakai.
        </p>
      ) : null}
    </div>
  );
}
