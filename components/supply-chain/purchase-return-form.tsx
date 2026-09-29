"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, PackageMinus, RotateCcw, TriangleAlert } from "lucide-react";

import { PhotoCapture } from "@/components/media/photo-capture";
import { JournalPreviewCard } from "@/components/supply-chain/journal-preview-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { buildReturnJournalPreview } from "@/lib/supply-chain/journal";
import { RETURN_REASON_META } from "@/lib/supply-chain/rules";
import type {
  DraftReturnLine,
  PurchaseOrder,
  PurchaseReturn,
  PurchaseReturnLine,
  ReturnReason,
  ReturnablePoLine,
} from "@/lib/supply-chain/types";
import type { ImageCapture } from "@/lib/media/image";
import { formatRupiah } from "@/lib/utils";

interface PurchaseReturnFormProps {
  receivedOrders: PurchaseOrder[];
  /** All returns for the branch, so returnable quantities can exclude claims. */
  returns: PurchaseReturn[];
  isSubmitting: boolean;
  isDemo: boolean;
  /** Loads server-authoritative returnable lines for the chosen PO. */
  onLoadLines: (poId: string) => Promise<ReturnablePoLine[]>;
  onSubmit: (input: {
    poId: string;
    reason: ReturnReason;
    notes: string;
    capture: ImageCapture | null;
    lines: { itemId: string; quantity: number; productId: string; productName: string; sku: string; unitCost: number }[];
  }) => void;
}

const NOTES_LIMIT = 400;

/**
 * Raises a return to vendor against a delivered purchase order.
 *
 * The photo is not decoration — `create_purchase_return()` refuses a return with
 * no proof path, because a debit note needs something to point at when the
 * vendor disputes it. Quantities are offered only up to what is still
 * returnable, and the database re-checks that number on submit.
 */
export function PurchaseReturnForm({
  receivedOrders,
  returns,
  isSubmitting,
  isDemo,
  onLoadLines,
  onSubmit,
}: PurchaseReturnFormProps) {
  const [poId, setPoId] = useState("");
  const [reason, setReason] = useState<ReturnReason>("DEFECTIVE");
  const [notes, setNotes] = useState("");
  const [capture, setCapture] = useState<ImageCapture | null>(null);
  const [lines, setLines] = useState<ReturnablePoLine[]>([]);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [isLoadingLines, setIsLoadingLines] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Server-authoritative when online, derived locally in demo so the form is
  // still explorable without a database.
  useEffect(() => {
    let cancelled = false;

    if (!poId) {
      setLines([]);
      setQuantities({});
      return;
    }

    const po = receivedOrders.find((order) => order.id === poId);

    if (!po) {
      setLines([]);
      return;
    }

    setIsLoadingLines(true);

    void (async () => {
      try {
        const remote = await onLoadLines(poId);

        if (cancelled) return;

        setLines(remote.length > 0 ? remote : deriveLocalLines(po, returns));
      } finally {
        if (!cancelled) setIsLoadingLines(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [poId, receivedOrders, returns, onLoadLines]);

  // Default every line to "all of what is left", since a defect usually affects
  // the whole delivery batch. The user can lower it.
  useEffect(() => {
    const next: Record<string, string> = {};

    for (const line of lines) {
      next[line.itemId] = `${line.returnableQty}`;
    }

    setQuantities(next);
  }, [lines]);

  const draftLines: DraftReturnLine[] = useMemo(
    () =>
      lines
        .map((line) => ({
          itemId: line.itemId,
          productId: line.productId,
          productName: line.productName,
          sku: line.sku,
          productType: line.productType,
          quantity: Number.parseInt(quantities[line.itemId] ?? "0", 10) || 0,
          unitCost: line.unitCost,
          returnableQty: line.returnableQty,
        }))
        .filter((line) => line.quantity > 0),
    [lines, quantities],
  );

  // The same rule the DB trigger applies, so the manager approves the entry
  // they were shown.
  const journalPreview = useMemo(() => {
    if (draftLines.length === 0) return null;

    const asReturnLines: PurchaseReturnLine[] = draftLines.map((line) => ({
      productId: line.productId,
      productName: line.productName,
      sku: line.sku,
      quantity: line.quantity,
      unitCost: line.unitCost,
      totalCost: Math.round(line.quantity * line.unitCost),
    }));

    const po = receivedOrders.find((order) => order.id === poId);
    const sequence = returns.length + 1;

    return buildReturnJournalPreview({
      returnNumber: po
        ? `RTV-${po.poNumber.replace(/^PO-/, "")}`
        : `RTV-draft-${sequence}`,
      debitNoteNumber: null,
      lines: asReturnLines,
    });
  }, [draftLines, receivedOrders, poId, returns.length]);

  const draftTotal = draftLines.reduce(
    (sum, line) => sum + line.quantity * line.unitCost,
    0,
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!poId) {
      setError("Pilih Purchase Order sumber barang yang diretur.");
      return;
    }

    if (!capture) {
      setError(
        "Foto bukti kondisi barang wajib diambil. Retur tanpa bukti akan ditolak sistem.",
      );
      return;
    }

    if (draftLines.length === 0) {
      setError("Isi jumlah barang yang akan diretur pada minimal satu baris.");
      return;
    }

    onSubmit({
      poId,
      reason,
      notes,
      capture,
      lines: draftLines.map((line) => ({
        itemId: line.itemId,
        quantity: line.quantity,
        productId: line.productId,
        productName: line.productName,
        sku: line.sku,
        unitCost: line.unitCost,
      })),
    });

    setPoId("");
    setNotes("");
    setCapture(null);
    setLines([]);
    setQuantities({});
  }

  const selectedPo = receivedOrders.find((order) => order.id === poId);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="rtv-po">Purchase Order</Label>
          <Select
            id="rtv-po"
            value={poId}
            onChange={(event) => setPoId(event.target.value)}
            className="h-10 sm:h-11"
          >
            <option value="">Pilih PO yang sudah diterima…</option>
            {receivedOrders.map((order) => (
              <option key={order.id} value={order.id}>
                {order.poNumber} · {order.vendorName}
              </option>
            ))}
          </Select>
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Retur hanya dapat diajukan untuk PO berstatus diterima. Dokumen dari
            PO yang masih dalam perjalanan tidak akan diterima sistem.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="rtv-reason">Alasan Retur</Label>
          <Select
            id="rtv-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value as ReturnReason)}
            className="h-10 sm:h-11"
          >
            {Object.entries(RETURN_REASON_META).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </Select>
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {RETURN_REASON_META[reason].hint}
          </p>
        </div>
      </div>

      {/* Line picker */}
      {poId ? (
        <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Barang yang Diretur
            </p>
            {isLoadingLines ? (
              <Badge variant="glass">
                <Loader2 className="h-3 w-3 animate-spin" />
                Memuat baris PO
              </Badge>
            ) : (
              <Badge variant="glass">
                {lines.length} baris dapat diretur
              </Badge>
            )}
          </div>

          {lines.length === 0 && !isLoadingLines ? (
            <p className="rounded-xl border border-dashed border-white/20 py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
              Semua barang pada PO ini sudah pernah diretur.
            </p>
          ) : (
            <div className="space-y-2">
              {lines.map((line) => {
                const entered = Number.parseInt(quantities[line.itemId] ?? "0", 10) || 0;
                const over = entered > line.returnableQty;

                return (
                  <div
                    key={line.itemId}
                    className="grid items-center gap-2 rounded-xl border border-white/15 bg-white/5 p-2.5 grid-cols-[1fr_auto] sm:grid-cols-[1.6fr_auto_auto]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {line.productName}
                      </p>
                      <p className="text-[10px] tabular-nums text-slate-600 dark:text-slate-400">
                        {line.sku} · diterima {line.receivedQty} · sudah diretur{" "}
                        {line.returnedQty} · sisa {line.returnableQty}
                      </p>
                    </div>

                    <Input
                      value={quantities[line.itemId] ?? ""}
                      onChange={(event) =>
                        setQuantities((current) => ({
                          ...current,
                          [line.itemId]: event.target.value,
                        }))
                      }
                      inputMode="numeric"
                      aria-label={`Jumlah retur ${line.productName}`}
                      className="h-10 sm:w-24"
                    />

                    <span className="text-xs tabular-nums text-slate-700 dark:text-slate-200 sm:text-right">
                      {formatRupiah(entered * line.unitCost)}
                    </span>

                    {over ? (
                      <p className="text-[10px] text-red-600 dark:text-red-300 col-span-2 sm:col-span-3">
                        Melebihi sisa yang dapat diretur ({line.returnableQty}).
                        Sistem akan menolak jumlah ini.
                      </p>
                    ) : null}
                  </div>
                );
              })}

              <div className="flex items-center justify-between rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3 py-2">
                <span className="text-xs font-semibold text-cyan-900 dark:text-cyan-100">
                  Nilai Pengajuan Retur
                </span>
                <span className="text-sm font-semibold tabular-nums text-cyan-900 dark:text-cyan-100">
                  {formatRupiah(draftTotal)}
                </span>
              </div>
            </div>
          )}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="rtv-notes">Keterangan Kerusakan</Label>
        <Textarea
          id="rtv-notes"
          value={notes}
          maxLength={NOTES_LIMIT}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Contoh: 3 botol bocor saat diterima, tutup tidak rapat."
          className="min-h-[72px]"
        />
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {notes.length}/{NOTES_LIMIT} karakter · keterangan ini masuk ke berkas
          retur dan audit log.
        </p>
      </div>

      <PhotoCapture
        capture={capture}
        onCapture={setCapture}
        disabled={isSubmitting}
        facingMode="environment"
        allowUpload
        label="Foto Bukti Barang Rusak"
        pendingLabel="Wajib diunggah"
        hint="Foto fisik barang cacat atau salah kirim. Foto ini jadi bukti saat vendor mempertanyakan nota debet."
      />

      {journalPreview ? (
        <JournalPreviewCard
          preview={journalPreview}
          emptyMessage="Jurnal akan dibuat otomatis saat retur disetujui."
        />
      ) : null}

      {selectedPo ? (
        <p className="rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
          Retur akan mengacu pada <strong>{selectedPo.poNumber}</strong> dari{" "}
          <strong>{selectedPo.vendorName}</strong>. Setelah disetujui manager,
          stok cabang otomatis dipotong, nota debet diterbitkan, dan jurnal retur
          diposting.
        </p>
      ) : null}

      {error ? (
        <p className="flex items-start gap-2 rounded-2xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px] leading-relaxed text-red-700 dark:text-red-200">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <Button type="submit" disabled={isSubmitting} className="h-10 sm:h-11 w-full sm:w-auto">
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <PackageMinus className="h-4 w-4" />
          )}
          Ajukan Retur
        </Button>
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {isDemo
            ? "Mode demo: pengajuan hanya tampil di layar ini; stok dan jurnal tidak berubah."
            : "Pengajuan masuk sebagai PENDING_APPROVAL. Stok baru berubah setelah disetujui manager."}
        </p>
        {isDemo ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setPoId(receivedOrders[0]?.id ?? "");
              setReason("DEFECTIVE");
              setNotes("Kemasan penyok saat diterima; isi tidak dapat dijual.");
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Isi Contoh
          </Button>
        ) : null}
      </div>
    </form>
  );
}

/**
 * Fallback returnable lines for demo mode.
 *
 * Mirrors `returnable_po_lines()`: what a PO actually received, less whatever a
 * live return has already claimed. Without the subtraction the form would offer
 * goods that are already on their way back to the vendor.
 */
function deriveLocalLines(
  po: PurchaseOrder,
  returns: PurchaseReturn[],
): ReturnablePoLine[] {
  const claimed = new Map<string, number>();

  for (const entry of returns) {
    if (entry.purchaseOrderId !== po.id) continue;
    if (entry.status === "REJECTED" || entry.status === "DRAFT") continue;

    for (const line of entry.lines) {
      claimed.set(line.productId, (claimed.get(line.productId) ?? 0) + line.quantity);
    }
  }

  return po.lines
    .map((line) => {
      const already = claimed.get(line.productId) ?? 0;

      return {
        itemId: line.id,
        productId: line.productId,
        productName: line.productName,
        sku: line.sku,
        // Products on a delivered PO are retail or consumable; a service is
        // never received, so this default never shows up as a returnable line.
        productType: line.sku.toUpperCase().startsWith("CSM-")
          ? ("CONSUMABLE" as const)
          : ("RETAIL" as const),
        unitCost: line.unitCost,
        receivedQty: line.receivedQty,
        returnedQty: already,
        returnableQty: Math.max(line.receivedQty - already, 0),
      };
    })
    .filter((line) => line.returnableQty > 0);
}
