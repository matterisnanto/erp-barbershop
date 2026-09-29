"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus, ShoppingCart, Trash2, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { computePoTotal } from "@/lib/supply-chain/rules";
import type { DraftLine, InventoryLine, Vendor } from "@/lib/supply-chain/types";
import { formatRupiah } from "@/lib/utils";

interface PurchaseOrderFormProps {
  vendors: Vendor[];
  inventory: InventoryLine[];
  isSubmitting: boolean;
  isDemo: boolean;
  onSubmit: (input: { vendorId: string; notes: string; lines: DraftLine[] }) => void;
}

const NOTES_LIMIT = 300;

/**
 * Manual purchase order.
 *
 * Lines are picked from the branch's own inventory so the unit cost defaults to
 * the product's cost price — the same fallback `create_purchase_order()` applies
 * server-side, which means what you see here is what gets written.
 */
export function PurchaseOrderForm({
  vendors,
  inventory,
  isSubmitting,
  isDemo,
  onSubmit,
}: PurchaseOrderFormProps) {
  const [vendorId, setVendorId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const orderable = useMemo(
    () => inventory.filter((line) => line.productType !== "SERVICE"),
    [inventory],
  );

  const total = computePoTotal(lines);

  function addLine() {
    const product = orderable.find((line) => line.productId === productId);

    if (!product) {
      setError("Pilih produk terlebih dahulu.");
      return;
    }

    const parsed = Number.parseInt(quantity, 10);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Jumlah harus lebih besar dari 0.");
      return;
    }

    setError(null);
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.productId);

      if (existing) {
        return current.map((line) =>
          line.productId === product.productId
            ? { ...line, quantity: line.quantity + parsed }
            : line,
        );
      }

      return [
        ...current,
        {
          productId: product.productId,
          productName: product.productName,
          sku: product.sku,
          quantity: parsed,
          unitCost: product.unitCost,
        },
      ];
    });
    setProductId("");
    setQuantity("1");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!vendorId) {
      setError("Vendor wajib dipilih.");
      return;
    }

    if (lines.length === 0) {
      setError("Tambahkan minimal satu barang.");
      return;
    }

    onSubmit({ vendorId, notes, lines });
    setLines([]);
    setNotes("");
    setVendorId("");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <ShoppingCart className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Purchase Order Manual
        </h3>
        <Badge variant="glass">Nomor PO dibuat server</Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="po-vendor">Vendor</Label>
          <Select
            id="po-vendor"
            value={vendorId}
            onChange={(event) => setVendorId(event.target.value)}
          >
            <option value="">Pilih vendor…</option>
            {vendors.map((vendor) => (
              <option key={vendor.id} value={vendor.id}>
                {vendor.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="po-notes">Catatan (opsional)</Label>
          <Textarea
            id="po-notes"
            value={notes}
            maxLength={NOTES_LIMIT}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Contoh: restok bulanan, kirim sebelum tanggal 5."
            className="min-h-[44px]"
          />
        </div>
      </div>

      {/* Line builder */}
      <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 dark:border-white/10">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Baris Pesanan
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1.6fr_repeat(2,minmax(0,1fr))_auto]">
          <Select
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            aria-label="Produk"
            className="min-h-[40px] sm:min-h-[44px]"
          >
            <option value="">Pilih produk…</option>
            {orderable.map((line) => (
              <option key={line.productId} value={line.productId}>
                {line.productName} ({line.sku}) · stok {line.stockQty}
              </option>
            ))}
          </Select>

          <Input
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            inputMode="numeric"
            aria-label="Jumlah"
            placeholder="Jumlah"
            className="h-10 sm:h-11"
          />

          <div className="flex h-10 sm:h-11 items-center rounded-xl border border-white/20 bg-white/5 px-3 text-xs tabular-nums text-slate-700 dark:text-slate-200">
            {(() => {
              const selected = orderable.find((line) => line.productId === productId);

              return selected ? formatRupiah(selected.unitCost) : "—";
            })()}
          </div>

          <Button type="button" variant="glass" size="md" onClick={addLine} className="h-10 sm:h-11">
            <Plus className="h-4 w-4" />
            Tambah
          </Button>
        </div>

        {lines.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/20 py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Belum ada baris. Pilih produk lalu tekan Tambah.
          </p>
        ) : (
          <div className="space-y-2">
            {lines.map((line) => (
              <div
                key={line.productId}
                className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 rounded-xl border border-white/15 bg-white/5 p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {line.productName}
                  </p>
                  <p className="text-[10px] tabular-nums text-slate-600 dark:text-slate-400">
                    {line.quantity} × {formatRupiah(line.unitCost)}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatRupiah(line.quantity * line.unitCost)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Hapus ${line.productName}`}
                  onClick={() =>
                    setLines((current) =>
                      current.filter((item) => item.productId !== line.productId),
                    )
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <div className="flex items-center justify-between rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3 py-2">
              <span className="text-xs font-semibold text-cyan-900 dark:text-cyan-100">
                Total PO
              </span>
              <span className="text-sm font-semibold tabular-nums text-cyan-900 dark:text-cyan-100">
                {formatRupiah(total)}
              </span>
            </div>
          </div>
        )}
      </div>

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
            <ShoppingCart className="h-4 w-4" />
          )}
          Simpan sebagai Draft
        </Button>
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {isDemo
            ? "Mode demo: PO hanya muncul di layar ini, tidak disimpan ke database."
            : "PO tersimpan sebagai DRAFT, siap diterbitkan ke vendor."}
        </p>
      </div>
    </form>
  );
}
