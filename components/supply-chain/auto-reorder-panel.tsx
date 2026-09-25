"use client";

import { Loader2, PackagePlus, ShoppingBasket, TriangleAlert, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  CreatedAutoPo,
  InventoryLine,
  ReorderCandidate,
  ReorderSkip,
} from "@/lib/supply-chain/types";
import { formatRupiah } from "@/lib/utils";

interface AutoReorderPanelProps {
  candidates: ReorderCandidate[];
  inventory: InventoryLine[];
  isGenerating: boolean;
  /** Result of the last sweep, or null before it has been run. */
  lastResult: { created: CreatedAutoPo[]; skipped: ReorderSkip[] } | null;
  onGenerate: () => void;
  isDemo: boolean;
}

const SKIP_LABELS: Record<ReorderSkip["reason"], string> = {
  VENDOR_BELUM_DIPETAKAN:
    "Vendor belum dipetakan pada produk ini (isi products.preferred_vendor_id)",
  SUDAH_ADA_PO_TERBUKA: "Sudah tercakup pada PO yang masih terbuka",
};

function severityVariant(candidate: ReorderCandidate) {
  if (candidate.stockQty <= 0) return "danger" as const;
  if (candidate.stockQty <= candidate.minStockAlert / 2) return "warning" as const;

  return "glass" as const;
}

/**
 * The Auto-Reorder Point.
 *
 * Reads whatever is at or below `min_stock_alert` and drafts one PO per
 * supplier. The draft is created by `generate_auto_reorder_pos()` — this panel
 * only previews the plan and reports the outcome, including which lines were
 * deliberately skipped and why. A product already on an open PO is never
 * ordered twice, so pressing the button a second time is harmless.
 */
export function AutoReorderPanel({
  candidates,
  inventory,
  isGenerating,
  lastResult,
  onGenerate,
  isDemo,
}: AutoReorderPanelProps) {
  const unitCost = new Map(inventory.map((line) => [line.productId, line.unitCost]));

  const orderable = candidates.filter(
    (candidate) => !candidate.hasOpenPo && candidate.preferredVendorId,
  );
  const blocked = candidates.filter((candidate) => candidate.hasOpenPo);
  const unmapped = candidates.filter(
    (candidate) => !candidate.hasOpenPo && !candidate.preferredVendorId,
  );

  const vendorCount = new Set(orderable.map((item) => item.preferredVendorId)).size;
  const plannedValue = orderable.reduce(
    (sum, item) => sum + item.suggestedQty * (unitCost.get(item.productId) ?? 0),
    0,
  );

  return (
    <section className="glass-card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Zap className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
            Auto-Reorder Point
          </h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Barang yang menyentuh <code>min_stock_alert</code> otomatis
            dikelompokkan per vendor dan dibuatkan Draft PO. Titik pesan ulang
            juga dipicu saat stok melewati ambang batas karena penjualan.
          </p>
        </div>
        <Badge variant={candidates.length > 0 ? "warning" : "success"}>
          {candidates.length > 0
            ? `${candidates.length} barang di bawah ambang`
            : "Semua stok aman"}
        </Badge>
      </div>

      {candidates.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/25 py-8 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
          Tidak ada stok yang menyentuh titik pesan ulang di cabang ini.
        </p>
      ) : (
        <div className="space-y-2">
          {candidates.map((candidate) => (
            <div
              key={candidate.productId}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10">
                <ShoppingBasket className="h-4 w-4 text-slate-700 dark:text-slate-200" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {candidate.productName}
                </p>
                <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                  {candidate.sku} · {candidate.vendorName ?? "vendor belum dipetakan"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={severityVariant(candidate)}>
                  stok {candidate.stockQty} / min {candidate.minStockAlert}
                </Badge>
                <Badge variant="glass">
                  <PackagePlus className="h-3 w-3" />
                  usul {candidate.suggestedQty}
                </Badge>
                {candidate.hasOpenPo ? (
                  <Badge variant="cyan">sudah ada PO</Badge>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {candidates.length > 0 ? (
        <div className="grid gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 dark:border-white/10 sm:grid-cols-3">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Draft PO akan dibuat
            </p>
            <p className="text-lg font-semibold text-slate-900 dark:text-white">
              {vendorCount} PO
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              untuk {orderable.length} barang
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Estimasi nilai
            </p>
            <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatRupiah(plannedValue)}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              harga pokok produk
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Dilewati
            </p>
            <p className="text-lg font-semibold text-slate-900 dark:text-white">
              {blocked.length + unmapped.length}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              perlu tindakan manual
            </p>
          </div>
        </div>
      ) : null}

      {blocked.length > 0 || unmapped.length > 0 ? (
        <div className="space-y-1.5 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
            <TriangleAlert className="h-3.5 w-3.5" />
            Tidak ikut dibuatkan PO
          </p>
          {[...blocked, ...unmapped].map((candidate) => (
            <p key={candidate.productId} className="text-[11px] leading-relaxed text-amber-900/90 dark:text-amber-100/90">
              <strong className="font-semibold">{candidate.productName}</strong>{" "}
              · {SKIP_LABELS[candidate.hasOpenPo ? "SUDAH_ADA_PO_TERBUKA" : "VENDOR_BELUM_DIPETAKAN"]}
            </p>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating || orderable.length === 0}
        >
          {isGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4" />
          )}
          Buat Draft PO Otomatis
        </Button>
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {isDemo
            ? "Mode demo: draft dibuat di layar ini saja, tidak dikirim ke server."
            : "Draft PO dibuat di database dengan nomor PO resmi; barang belum bertambah sebelum diterima."}
        </p>
      </div>

      {lastResult ? (
        <div className="space-y-2 rounded-2xl border border-cyan-400/30 bg-cyan-400/10 p-3">
          <p className="text-xs font-semibold text-cyan-900 dark:text-cyan-100">
            {lastResult.created.length > 0
              ? `${lastResult.created.length} draft PO dibuat:`
              : "Tidak ada draft PO baru."}
          </p>
          {lastResult.created.map((po) => (
            <p
              key={po.purchaseOrderId}
              className="text-[11px] leading-relaxed text-cyan-900/90 dark:text-cyan-100/90"
            >
              <strong className="font-semibold">{po.poNumber}</strong> ·{" "}
              {po.vendorName} · {po.lineCount} baris ·{" "}
              {formatRupiah(po.totalAmount)}
            </p>
          ))}
          {lastResult.skipped.map((skip) => (
            <p
              key={`${skip.sku}-${skip.reason}`}
              className="text-[11px] leading-relaxed text-amber-900/90 dark:text-amber-100/90"
            >
              {skip.productName} dilewati — {SKIP_LABELS[skip.reason]}
            </p>
          ))}
        </div>
      ) : null}
    </section>
  );
}
