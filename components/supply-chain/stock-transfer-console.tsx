"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Database,
  Loader2,
  PackageCheck,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Truck,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createStockTransferAction,
  fetchTransfersWorkspaceAction,
  transitionStockTransferAction,
} from "@/app/(dashboard)/supply-chain/actions";
import {
  DEMO_BRANCH_CODE,
  applyDemoTransferReceive,
  applyDemoTransferShip,
  demoDocumentNumber,
} from "@/lib/supply-chain/demo";
import {
  TRANSFER_FLOW,
  TRANSFER_STATUS_META,
  flowStepIndex,
  nextTransferAction,
  canRejectTransfer,
} from "@/lib/supply-chain/rules";
import type {
  DraftTransferLine,
  InventoryLine,
  StockTransfer,
  TransferStatus,
} from "@/lib/supply-chain/types";
import type { DataSource } from "@/lib/types/workspace";
import { cn, formatDate, formatRupiah } from "@/lib/utils";

interface StockTransferConsoleProps {
  sourceBranchId: string;
  sourceBranchName: string;
  mode: DataSource;
  /** Every branch the workspace can see, minus the source. */
  targets: { id: string; name: string; city: string }[];
  initialTransfers: StockTransfer[];
  initialInventory: InventoryLine[];
}

interface Flash {
  tone: "ok" | "warn" | "error";
  message: string;
}

const FLASH_STYLES: Record<Flash["tone"], string> = {
  ok: "border-emerald-400/30 bg-emerald-400/10 text-emerald-800 dark:text-emerald-100",
  warn: "border-amber-400/30 bg-amber-400/10 text-amber-800 dark:text-amber-100",
  error: "border-red-400/30 bg-red-400/10 text-red-700 dark:text-red-200",
};

const NOTES_LIMIT = 300;

/**
 * Inter-branch stock transfer desk.
 *
 * The pipeline is PENDING → APPROVED → SHIPPED → RECEIVED, and the stock moves
 * in two separate steps on purpose: the source is debited at SHIPPED, the
 * target credited at RECEIVED, and goods in between belong to neither branch's
 * on-hand figure. That also means a shortage for the *target* branch surfaces at
 * approval time, while a shortage for the *source* branch blocks the shipment —
 * the last moment the goods can still be held back.
 */
export function StockTransferConsole({
  sourceBranchId,
  sourceBranchName,
  mode,
  targets,
  initialTransfers,
  initialInventory,
}: StockTransferConsoleProps) {
  const isDemo = mode === "demo";

  const [transfers, setTransfers] = useState(initialTransfers);
  const [inventory, setInventory] = useState(initialInventory);
  const [targetBranchId, setTargetBranchId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<DraftTransferLine[]>([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const branchNameById = useMemo(() => {
    const map = new Map<string, string>([[sourceBranchId, sourceBranchName]]);

    for (const target of targets) {
      map.set(target.id, target.name);
    }

    return map;
  }, [sourceBranchId, sourceBranchName, targets]);

  const stats = useMemo(() => {
    const inFlight = transfers.filter(
      (transfer) =>
        transfer.status === "PENDING" || transfer.status === "APPROVED",
    );
    const shipping = transfers.filter((transfer) => transfer.status === "SHIPPED");

    return {
      awaitingDecision: inFlight.length,
      inTransit: shipping.length,
      inTransitUnits: shipping.reduce(
        (sum, transfer) =>
          sum + transfer.lines.reduce((lineSum, line) => lineSum + line.quantity, 0),
        0,
      ),
      inbound: transfers.filter(
        (transfer) =>
          transfer.targetBranchId === sourceBranchId &&
          transfer.status !== "RECEIVED" &&
          transfer.status !== "REJECTED",
      ).length,
    };
  }, [transfers, sourceBranchId]);

  // ── Read ──────────────────────────────────────────────────────────────────

  const refresh = useCallback(async () => {
    if (isDemo) return;

    setIsRefreshing(true);

    try {
      const result = await fetchTransfersWorkspaceAction({
        branchId: sourceBranchId,
      });

      if (!result.ok) {
        setFlash({ tone: "error", message: result.message });
        return;
      }

      setTransfers(result.transfers);
      setInventory(result.inventory);
    } finally {
      setIsRefreshing(false);
    }
  }, [isDemo, sourceBranchId]);

  // ── Line builder ──────────────────────────────────────────────────────────

  function addLine() {
    const product = inventory.find((line) => line.productId === productId);

    if (!product) {
      setError("Pilih barang terlebih dahulu.");
      return;
    }

    const parsed = Number.parseInt(quantity, 10);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Jumlah harus lebih besar dari 0.");
      return;
    }

    if (parsed > product.stockQty) {
      setError(
        `Stok ${product.productName} hanya ${product.stockQty}. Transfer tidak boleh melebihi stok cabang asal.`,
      );
      return;
    }

    setError(null);
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.productId);

      if (existing) {
        const next = existing.quantity + parsed;

        if (next > product.stockQty) {
          setError(
            `Total transfer ${product.productName} melebihi stok (${product.stockQty}).`,
          );
          return current;
        }

        return current.map((line) =>
          line.productId === product.productId
            ? { ...line, quantity: next }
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
          availableQty: product.stockQty,
        },
      ];
    });
    setProductId("");
    setQuantity("1");
  }

  // ── Create ────────────────────────────────────────────────────────────────

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFlash(null);
    setError(null);

    if (!targetBranchId) {
      setError("Pilih cabang tujuan.");
      return;
    }

    if (lines.length === 0) {
      setError("Tambahkan minimal satu barang untuk ditransfer.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isDemo) {
        const sequence = transfers.length + 1;
        const transferNumber = demoDocumentNumber(
          "TRF",
          DEMO_BRANCH_CODE,
          sequence,
        );
        const target = targets.find((item) => item.id === targetBranchId);

        setTransfers((current) => [
          {
            id: `demo-trf-new-${sequence}`,
            transferNumber,
            sourceBranchId,
            sourceBranchName,
            targetBranchId,
            targetBranchName: target?.name ?? "Cabang tujuan",
            status: "PENDING",
            notes: notes || null,
            createdAt: new Date().toISOString(),
            shippedAt: null,
            receivedAt: null,
            lines: lines.map((line) => ({
              productId: line.productId,
              productName: line.productName,
              sku: line.sku,
              quantity: line.quantity,
            })),
          },
          ...current,
        ]);
        setFlash({
          tone: "ok",
          message: `Transfer ${transferNumber} diajukan dan menunggu persetujuan (mode demo). Stok belum berubah.`,
        });
        setLines([]);
        setNotes("");
        setTargetBranchId("");
        return;
      }

      const result = await createStockTransferAction({
        sourceBranchId,
        targetBranchId,
        notes,
        lines: lines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
        })),
      });

      if (!result.ok) {
        setFlash({ tone: "error", message: result.message });
        return;
      }

      setFlash({ tone: "ok", message: result.message });
      setLines([]);
      setNotes("");
      setTargetBranchId("");
      await refresh();
    } catch (cause) {
      setFlash({
        tone: "error",
        message:
          cause instanceof Error ? cause.message : "Gagal mengajukan transfer.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Pipeline ──────────────────────────────────────────────────────────────

  async function handleTransition(transfer: StockTransfer, next: TransferStatus) {
    setFlash(null);
    setBusyId(transfer.id);

    try {
      if (isDemo) {
        // Mirror the DB trigger: the source loses stock at SHIPPED, the target
        // gains it at RECEIVED. Demo only tracks this branch's inventory, so the
        // inbound half is reported without mutating a ledger it does not hold.
        if (next === "SHIPPED") {
          setInventory((current) => applyDemoTransferShip(current, transfer));
        }

        if (next === "RECEIVED" && transfer.targetBranchId === sourceBranchId) {
          setInventory((current) => applyDemoTransferReceive(current, transfer));
        }

        setTransfers((current) =>
          current.map((entry) =>
            entry.id === transfer.id
              ? {
                  ...entry,
                  status: next,
                  shippedAt:
                    next === "SHIPPED" ? new Date().toISOString() : entry.shippedAt,
                  receivedAt:
                    next === "RECEIVED"
                      ? new Date().toISOString()
                      : entry.receivedAt,
                }
              : entry,
          ),
        );

        const copy: Record<TransferStatus, string> = {
          PENDING: `Transfer ${transfer.transferNumber} dikembalikan ke antrean (mode demo).`,
          APPROVED: `Transfer ${transfer.transferNumber} disetujui (mode demo).`,
          SHIPPED: `Transfer ${transfer.transferNumber} dikirim (mode demo). Stok cabang asal di layar ini sudah dipotong.`,
          RECEIVED: `Transfer ${transfer.transferNumber} diterima (mode demo).`,
          REJECTED: `Transfer ${transfer.transferNumber} ditolak (mode demo). Tidak ada mutasi stok.`,
        };

        setFlash({ tone: next === "REJECTED" ? "warn" : "ok", message: copy[next] });
        return;
      }

      const result = await transitionStockTransferAction({
        transferId: transfer.id,
        next,
      });

      if (!result.ok) {
        setFlash({ tone: "error", message: result.message });
        return;
      }

      setFlash({ tone: "ok", message: result.message });
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  const FlashIcon = flash?.tone === "ok" ? CheckCircle2 : AlertTriangle;
  const incoming = transfers.filter(
    (transfer) => transfer.targetBranchId === sourceBranchId,
  );
  const outgoing = transfers.filter(
    (transfer) => transfer.sourceBranchId === sourceBranchId,
  );

  return (
    <div className="space-y-2 sm:space-y-4">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Menunggu Keputusan",
            value: `${stats.awaitingDecision}`,
            hint: "butuh persetujuan manager",
            Icon: Send,
          },
          {
            label: "Dalam Perjalanan",
            value: `${stats.inTransit}`,
            hint: "stok keluar dari cabang asal",
            Icon: Truck,
          },
          {
            label: "Unit di Jalan",
            value: `${stats.inTransitUnits}`,
            hint: "milik cabang mana pun",
            Icon: ArrowRightLeft,
          },
          {
            label: "Kiriman Masuk",
            value: `${stats.inbound}`,
            hint: "menuju cabang ini",
            Icon: PackageCheck,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-card space-y-2 p-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/20 bg-white/10">
              <kpi.Icon className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />
            </span>
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {kpi.label}
            </p>
            <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {kpi.value}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-500">
              {kpi.hint}
            </p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isDemo ? "warning" : "success"}>
            <Database className="h-3 w-3" />
            {isDemo ? "Mode demo" : "Supabase live"}
          </Badge>
          <Badge variant="glass">Asal · {sourceBranchName}</Badge>
        </div>

        <Button
          type="button"
          variant="glass"
          size="sm"
          onClick={() => void refresh()}
          disabled={isRefreshing || isDemo}
          className="text-slate-900 dark:text-white"
          title={isDemo ? "Tidak tersedia tanpa backend" : "Muat ulang dari database"}
        >
          {isRefreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Muat Ulang
        </Button>
      </div>

      {flash ? (
        <div
          className={cn(
            "glass-card flex items-start gap-3 border p-3 text-sm",
            FLASH_STYLES[flash.tone],
          )}
        >
          <FlashIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1 leading-relaxed">{flash.message}</p>
          <Button type="button" variant="ghost" size="sm" onClick={() => setFlash(null)}>
            Tutup
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1fr_1.15fr]">
        {/* ── Request form ─────────────────────────────────────────────── */}
        <section className="glass-card h-fit space-y-2 sm:space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <ArrowRightLeft className="h-3 w-3" />
              Pengajuan Transfer
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Kirim barang dari cabang ini ke cabang lain. Stok cabang asal baru
            dipotong saat status berubah menjadi <strong>Dikirim</strong>, dan
            stok cabang tujuan bertambah saat <strong>Diterima</strong> — selama
            di perjalanan barang tidak dihitung milik siapa pun.
          </p>

          <form onSubmit={handleSubmit} className="space-y-2 sm:space-y-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4">
              <div className="space-y-2">
                <Label htmlFor="trf-target">Cabang Tujuan</Label>
                <Select
                  id="trf-target"
                  value={targetBranchId}
                  onChange={(event) => setTargetBranchId(event.target.value)}
                >
                  <option value="">Pilih cabang tujuan…</option>
                  {targets.map((target) => (
                    <option key={target.id} value={target.id}>
                      {target.name} · {target.city}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="trf-notes">Catatan (opsional)</Label>
                <Textarea
                  id="trf-notes"
                  value={notes}
                  maxLength={NOTES_LIMIT}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Contoh: Kemang kehabisan pomade akhir pekan lalu."
                  className="min-h-[44px]"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 dark:border-white/10">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Barang yang Ditransfer
              </p>

              <div className="grid gap-2 sm:grid-cols-[1.6fr_repeat(2,minmax(0,1fr))_auto]">
                <Select
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                  aria-label="Barang"
                >
                  <option value="">Pilih barang…</option>
                  {inventory
                    .filter((line) => line.productType !== "SERVICE")
                    .map((line) => (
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
                />

                <div className="flex h-11 items-center rounded-xl border border-white/20 bg-white/5 px-3 text-xs tabular-nums text-slate-700 dark:text-slate-200">
                  {(() => {
                    const selected = inventory.find(
                      (line) => line.productId === productId,
                    );

                    return selected ? `stok ${selected.stockQty}` : "—";
                  })()}
                </div>

                <Button type="button" variant="glass" size="md" onClick={addLine}>
                  <Plus className="h-4 w-4" />
                  Tambah
                </Button>
              </div>

              {lines.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/20 py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
                  Belum ada barang. Pilih barang lalu tekan Tambah.
                </p>
              ) : (
                <div className="space-y-2">
                  {lines.map((line) => (
                    <div
                      key={line.productId}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {line.productName}
                        </p>
                        <p className="text-[10px] tabular-nums text-slate-600 dark:text-slate-400">
                          {line.quantity} unit · tersedia {line.availableQty}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${line.productName}`}
                        onClick={() =>
                          setLines((current) =>
                            current.filter(
                              (item) => item.productId !== line.productId,
                            ),
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error ? (
              <p className="flex items-start gap-2 rounded-2xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px] leading-relaxed text-red-700 dark:text-red-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Ajukan Transfer
              </Button>
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {isDemo
                  ? "Mode demo: pengajuan hanya tampil di layar ini; stok tidak termutasi di database."
                  : "Pengajuan masuk sebagai PENDING dan menunggu persetujuan manager sebelum barang keluar."}
              </p>
            </div>
          </form>
        </section>

        {/* ── Pipeline ─────────────────────────────────────────────────── */}
        <section className="glass-card space-y-2 sm:space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <ArrowRightLeft className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
              Alur Transfer Antar-Cabang
            </h2>
            <Badge variant="glass">
              {outgoing.length} keluar · {incoming.length} masuk
            </Badge>
          </div>

          {transfers.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/25 py-8 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
              Belum ada transfer stok yang melibatkan cabang ini.
            </p>
          ) : (
            <div className="space-y-3">
              {transfers.map((transfer) => {
                const meta = TRANSFER_STATUS_META[transfer.status];
                const action = nextTransferAction(transfer.status);
                const busy = busyId === transfer.id;
                const stepIndex = flowStepIndex(TRANSFER_FLOW, transfer.status);
                const isInbound = transfer.targetBranchId === sourceBranchId;
                const isRejected = transfer.status === "REJECTED";

                return (
                  <article
                    key={transfer.id}
                    className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 dark:border-white/10"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-white">
                            {transfer.transferNumber}
                          </p>
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                          <Badge variant={isInbound ? "cyan" : "glass"}>
                            {isInbound ? "Masuk" : "Keluar"}
                          </Badge>
                        </div>
                        <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                          {branchNameById.get(transfer.sourceBranchId) ??
                            transfer.sourceBranchName ??
                            "Cabang asal"}{" "}
                          →{" "}
                          {branchNameById.get(transfer.targetBranchId) ??
                            transfer.targetBranchName ??
                            "Cabang tujuan"}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Diajukan {formatDate(transfer.createdAt)}
                          {transfer.shippedAt
                            ? ` · dikirim ${formatDate(transfer.shippedAt)}`
                            : ""}
                          {transfer.receivedAt
                            ? ` · diterima ${formatDate(transfer.receivedAt)}`
                            : ""}
                        </p>
                      </div>

                      <Badge variant="glass">
                        {transfer.lines.reduce(
                          (sum, line) => sum + line.quantity,
                          0,
                        )}{" "}
                        unit
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {TRANSFER_FLOW.map((step, index) => {
                        const reached = !isRejected && stepIndex >= index;

                        return (
                          <span
                            key={step}
                            className={
                              isRejected
                                ? "rounded-full border border-red-400/25 bg-red-400/10 px-2.5 py-0.5 text-[10px] font-medium text-red-700 dark:text-red-200"
                                : reached
                                  ? "rounded-full border border-cyan-400/30 bg-cyan-400/15 px-2.5 py-0.5 text-[10px] font-medium text-cyan-800 dark:text-cyan-200"
                                  : "rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400"
                            }
                          >
                            {TRANSFER_STATUS_META[step].label}
                          </span>
                        );
                      })}
                      {isRejected ? (
                        <Badge variant="danger">
                          <XCircle className="h-3 w-3" />
                          Ditolak
                        </Badge>
                      ) : null}
                    </div>

                    <div className="space-y-1">
                      {transfer.lines.map((line) => (
                        <div
                          key={`${transfer.id}-${line.productId}`}
                          className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="truncate text-slate-600 dark:text-slate-400">
                            {line.productName}{" "}
                            <span className="font-mono text-[10px] text-slate-500">
                              {line.sku}
                            </span>
                          </span>
                          <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                            {line.quantity} unit
                          </span>
                        </div>
                      ))}
                    </div>

                    {transfer.notes ? (
                      <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {transfer.notes}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      {action ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleTransition(transfer, action.next)}
                          title={action.hint}
                        >
                          {busy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : action.next === "SHIPPED" ? (
                            <Truck className="h-4 w-4" />
                          ) : action.next === "RECEIVED" ? (
                            <PackageCheck className="h-4 w-4" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          {action.label}
                        </Button>
                      ) : (
                        <Badge variant={isRejected ? "danger" : "success"}>
                          {isRejected ? "Tidak ada langkah lanjutan" : "Alur selesai"}
                        </Badge>
                      )}

                      {canRejectTransfer(transfer.status) ? (
                        <Button
                          type="button"
                          variant="glass"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleTransition(transfer, "REJECTED")}
                          className="text-slate-900 dark:text-white"
                        >
                          <XCircle className="h-4 w-4" />
                          Tolak
                        </Button>
                      ) : null}

                      {action ? (
                        <span className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                          {action.hint}
                        </span>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-500">
        Total nilai stok cabang ini tercatat{" "}
        {formatRupiah(
          inventory.reduce((sum, line) => sum + line.stockQty * line.unitCost, 0),
        )}{" "}
        pada {inventory.length} baris inventaris.
      </p>
    </div>
  );
}
