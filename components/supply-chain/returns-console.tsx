"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Database,
  Loader2,
  PackageMinus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import { PurchaseReturnForm } from "@/components/supply-chain/purchase-return-form";
import { PurchaseReturnPanel } from "@/components/supply-chain/purchase-return-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  createPurchaseReturnAction,
  fetchReturnJournalAction,
  fetchReturnableLinesAction,
  fetchReturnsWorkspaceAction,
  transitionPurchaseReturnAction,
} from "@/app/(dashboard)/supply-chain/actions";
import {
  DEMO_BRANCH_CODE,
  demoDebitNoteNumber,
  demoDocumentNumber,
} from "@/lib/supply-chain/demo";
import { buildReturnJournalPreview } from "@/lib/supply-chain/journal";
import { RETURN_STATUS_META } from "@/lib/supply-chain/rules";
import { uploadRtvEvidence } from "@/lib/supply-chain/storage";
import type {
  JournalPreview,
  PurchaseOrder,
  PurchaseReturn,
  ReturnReason,
  ReturnStatus,
  ReturnablePoLine,
} from "@/lib/supply-chain/types";
import type { ImageCapture } from "@/lib/media/image";
import type { DataSource } from "@/lib/types/workspace";
import { cn, formatRupiah } from "@/lib/utils";

interface ReturnsConsoleProps {
  branchId: string;
  branchName: string;
  userId: string;
  mode: DataSource;
  initialReturns: PurchaseReturn[];
  initialOrders: PurchaseOrder[];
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

/**
 * Return to Vendor desk.
 *
 * Two things are deliberately not optimistic here, unlike the POS:
 *
 *  1. The returns are **not** queued in IndexedDB. Approving issues a debit note
 *     number and posts a journal entry, and two devices replaying the same
 *     approval offline would produce two documents for one physical return.
 *  2. The photo uploads immediately, before the return row exists, because
 *     `create_purchase_return()` rejects a return with no proof path. A queued
 *     upload would mean either a return with a dangling photo or a blocked form.
 */
export function ReturnsConsole({
  branchId,
  branchName,
  userId,
  mode,
  initialReturns,
  initialOrders,
}: ReturnsConsoleProps) {
  const isDemo = mode === "demo";

  const [returns, setReturns] = useState(initialReturns);
  const [orders, setOrders] = useState(initialOrders);
  const [postedJournals, setPostedJournals] = useState<
    Record<string, JournalPreview>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);

  const stats = useMemo(() => {
    const pending = returns.filter((entry) => entry.status === "PENDING_APPROVAL");
    const approved = returns.filter((entry) => entry.status === "APPROVED");

    return {
      pending: pending.length,
      approved: approved.length,
      outstanding: pending.reduce(
        (sum, entry) => sum + entry.totalRefundAmount,
        0,
      ),
      recovered: returns
        .filter((entry) => entry.status === "COMPLETED")
        .reduce((sum, entry) => sum + entry.totalRefundAmount, 0),
    };
  }, [returns]);

  // ── Read paths ────────────────────────────────────────────────────────────

  const refresh = useCallback(async () => {
    if (isDemo) return;

    setIsRefreshing(true);

    try {
      const result = await fetchReturnsWorkspaceAction({ branchId });

      if (!result.ok) {
        setFlash({ tone: "error", message: result.message });
        return;
      }

      setReturns(result.returns);
      setOrders(result.receivedOrders);
    } finally {
      setIsRefreshing(false);
    }
  }, [branchId, isDemo]);

  /**
   * Returnable lines for a chosen PO.
   *
   * Demo mode returns an empty array and lets the form derive them from the PO
   * plus the existing returns, so the two paths never disagree about what is
   * on the returnable list.
   */
  const loadReturnableLines = useCallback(
    async (poId: string): Promise<ReturnablePoLine[]> => {
      if (isDemo) return [];

      const result = await fetchReturnableLinesAction({ poId });

      return result.ok ? result.lines : [];
    },
    [isDemo],
  );

  const loadPostedJournal = useCallback(
    async (returnId: string) => {
      if (isDemo) return;

      const result = await fetchReturnJournalAction({
        purchaseReturnId: returnId,
      });

      if (result.ok && result.preview) {
        setPostedJournals((current) => ({
          ...current,
          [returnId]: result.preview as JournalPreview,
        }));
      }
    },
    [isDemo],
  );

  // ── Create ────────────────────────────────────────────────────────────────

  async function handleCreate(input: {
    poId: string;
    reason: ReturnReason;
    notes: string;
    capture: ImageCapture | null;
    lines: {
      itemId: string;
      quantity: number;
      productId: string;
      productName: string;
      sku: string;
      unitCost: number;
    }[];
  }) {
    setFlash(null);
    setIsSubmitting(true);

    try {
      const po = orders.find((order) => order.id === input.poId);

      if (!po) {
        setFlash({ tone: "error", message: "Purchase Order tidak ditemukan." });
        return;
      }

      if (isDemo) {
        const sequence = returns.length + 1;

        setReturns((current) => [
          {
            id: `demo-rtv-new-${sequence}`,
            returnNumber: demoDocumentNumber(
              "RTV",
              DEMO_BRANCH_CODE,
              sequence,
            ),
            purchaseOrderId: po.id,
            poNumber: po.poNumber,
            vendorName: po.vendorName,
            branchId,
            status: "PENDING_APPROVAL",
            reason: input.reason,
            proofPhotoUrl: null,
            notes: input.notes || null,
            totalRefundAmount: Math.round(
              input.lines.reduce(
                (sum, line) => sum + line.quantity * line.unitCost,
                0,
              ),
            ),
            debitNoteNumber: null,
            createdAt: new Date().toISOString(),
            lines: input.lines.map((line) => ({
              productId: line.productId,
              productName: line.productName,
              sku: line.sku,
              quantity: line.quantity,
              unitCost: line.unitCost,
              totalCost: Math.round(line.quantity * line.unitCost),
            })),
          },
          ...current,
        ]);
        setFlash({
          tone: "ok",
          message:
            "Pengajuan retur dibuat di layar ini dan menunggu persetujuan (mode demo). Stok belum berubah.",
        });
        return;
      }

      if (!input.capture) {
        setFlash({ tone: "error", message: "Foto bukti barang wajib diunggah." });
        return;
      }

      // Uploaded first: the RPC refuses a return without a proof path, so the
      // photo cannot be deferred to the sync queue.
      const proofPath = await uploadRtvEvidence({
        userId,
        dataUrl: input.capture.dataUrl,
        createdAt: new Date().toISOString(),
      });

      if (!proofPath) {
        setFlash({
          tone: "error",
          message:
            "Foto bukti gagal diunggah. Periksa koneksi lalu coba lagi — retur tanpa bukti akan ditolak sistem.",
        });
        return;
      }

      const result = await createPurchaseReturnAction({
        branchId,
        poId: input.poId,
        reason: input.reason,
        notes: input.notes,
        proofPhotoPath: proofPath,
        lines: input.lines.map((line) => ({
          itemId: line.itemId,
          quantity: line.quantity,
        })),
      });

      if (!result.ok) {
        setFlash({ tone: "error", message: result.message });
        return;
      }

      setFlash({ tone: "ok", message: result.message });
      await refresh();
    } catch (error) {
      setFlash({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Gagal mengajukan retur.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Transitions ───────────────────────────────────────────────────────────

  async function handleTransition(
    entry: PurchaseReturn,
    next: Extract<ReturnStatus, "APPROVED" | "REJECTED" | "SHIPPED" | "COMPLETED">,
    reviewNote: string,
  ) {
    setFlash(null);
    setBusyId(entry.id);

    try {
      if (isDemo) {
        const debitNoteNumber =
          next === "APPROVED" && entry.lines.length > 0
            ? (entry.debitNoteNumber ??
              demoDebitNoteNumber(countWithDebitNote(returns) + 1))
            : entry.debitNoteNumber;

        setReturns((current) =>
          current.map((currentEntry) =>
            currentEntry.id === entry.id
              ? { ...currentEntry, status: next, debitNoteNumber }
              : currentEntry,
          ),
        );

        if (next === "APPROVED") {
          // Mirrors the DB trigger exactly: the journal is posted from the
          // server-authoritative line costs, not from anything the user typed.
          setPostedJournals((current) => ({
            ...current,
            [entry.id]: buildReturnJournalPreview({
              returnNumber: entry.returnNumber,
              debitNoteNumber,
              lines: entry.lines,
            }),
          }));
        }

        setFlash({
          tone: next === "REJECTED" ? "warn" : "ok",
          message:
            next === "APPROVED"
              ? `Retur ${entry.returnNumber} disetujui (mode demo). Nota debet ${debitNoteNumber}, stok dipotong ${formatRupiah(entry.totalRefundAmount)}, jurnal diposting — semuanya hanya di layar ini.`
              : next === "REJECTED"
                ? `Retur ${entry.returnNumber} ditolak (mode demo). Tidak ada perubahan stok maupun jurnal.`
                : `Status retur ${entry.returnNumber} diperbarui menjadi ${RETURN_STATUS_META[next].label} (mode demo).`,
        });
        return;
      }

      const result = await transitionPurchaseReturnAction({
        returnId: entry.id,
        next,
        reviewNote,
      });

      if (!result.ok) {
        setFlash({ tone: "error", message: result.message });
        return;
      }

      if (result.status === "APPROVED") {
        await loadPostedJournal(entry.id);
      }

      setFlash({ tone: "ok", message: result.message });
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  const FlashIcon = flash?.tone === "ok" ? CheckCircle2 : AlertTriangle;

  const STATUS_FILTER_TABS: {
    label: string;
    value: "ALL" | "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "COMPLETED" | "REJECTED";
  }[] = [
    { label: "Semua", value: "ALL" },
    { label: "Draft", value: "DRAFT" },
    { label: "Menunggu Approval", value: "PENDING_APPROVAL" },
    { label: "Disetujui", value: "APPROVED" },
    { label: "Selesai", value: "COMPLETED" },
    { label: "Ditolak", value: "REJECTED" },
  ];

  const [filterStatus, setFilterStatus] = useState<(typeof STATUS_FILTER_TABS)[number]["value"]>("ALL");

  const filteredReturns = useMemo(
    () =>
      filterStatus === "ALL"
        ? returns
        : returns.filter((entry) => entry.status === filterStatus),
    [returns, filterStatus],
  );

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="space-y-1">
          <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Retur Pembelian / RTV
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Pengajuan barang cacat / salah kirim ke vendor.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            document.getElementById("rtv-form-section")?.scrollIntoView({ behavior: "smooth" });
          }}
          className="h-10 sm:h-11 w-full sm:w-auto"
        >
          <PackageMinus className="h-4 w-4" />
          Pengajuan Retur Baru
        </Button>
      </div>

      {/* ── Status Filter Tabs ───────────────────────────────────────────────── */}
      <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-2">
        {STATUS_FILTER_TABS.map((tab) => {
          const isActive = filterStatus === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilterStatus(tab.value)}
              className={cn(
                "shrink-0 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200",
                isActive
                  ? "bg-cyan-500/20 text-cyan-700 border border-cyan-400/30 dark:bg-cyan-400/15 dark:text-cyan-300 dark:border-cyan-400/20"
                  : "bg-white/5 text-slate-600 border border-white/15 hover:bg-white/10 dark:bg-black/20 dark:text-slate-400 dark:border-white/10 dark:hover:bg-white/5",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── KPI Grid ──────────────────────────────────────────────────────── */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
        {[
          {
            label: "Menunggu Persetujuan",
            value: `${stats.pending}`,
            hint: "belum ada mutasi stok",
            Icon: PackageMinus,
          },
          {
            label: "Nilai Menunggu",
            value: formatRupiah(stats.outstanding),
            hint: "potensi nota debet",
            Icon: Coins,
          },
          {
            label: "Disetujui / Dikirim",
            value: `${stats.approved}`,
            hint: "stok sudah dipotong",
            Icon: ShieldCheck,
          },
          {
            label: "Nilai Selesai",
            value: formatRupiah(stats.recovered),
            hint: "dana/barang pengganti diterima",
            Icon: CheckCircle2,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-card space-y-1.5 sm:space-y-2 p-3 sm:p-4">
            <span className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl border border-white/20 bg-white/10">
              <kpi.Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-cyan-700 dark:text-cyan-300" />
            </span>
            <p className="text-[9px] sm:text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {kpi.label}
            </p>
            <p className="text-base sm:text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {kpi.value}
            </p>
            <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-500">
              {kpi.hint}
            </p>
          </div>
        ))}
      </section>

      {/* ── Badges & Refresh ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Badge variant={isDemo ? "warning" : "success"}>
            <Database className="h-3 w-3" />
            {isDemo ? "Mode demo" : "Supabase live"}
          </Badge>
          <Badge variant="glass">{branchName}</Badge>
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
          <span className="hidden sm:inline">Muat Ulang</span>
        </Button>
      </div>

      {/* ── Flash Message ────────────────────────────────────────────────────── */}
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

      {/* ── Main Content Grid ─────────────────────────────────────────────────── */}
      <div className="grid gap-4 xl:grid-cols-[1fr_1.1fr]">
        <section id="rtv-form-section" className="glass-card h-fit space-y-2 sm:space-y-4 p-3.5 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <PackageMinus className="h-3 w-3" />
              Pengajuan Retur
            </Badge>
            <Badge variant="glass">
              {orders.length} PO siap diretur
            </Badge>
          </div>
          <p className="text-[11px] sm:text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Barang cacat atau salah kirim dikembalikan ke vendor berdasarkan PO
            yang sudah diterima. Foto bukti wajib, dan jumlah retur dibatasi
            sisa barang yang belum pernah diretur.
          </p>

          <PurchaseReturnForm
            receivedOrders={orders}
            returns={returns}
            isSubmitting={isSubmitting}
            isDemo={isDemo}
            onLoadLines={loadReturnableLines}
            onSubmit={(input) => void handleCreate(input)}
          />
        </section>

        <PurchaseReturnPanel
          returns={filteredReturns}
          isDemo={isDemo}
          busyId={busyId}
          postedJournals={postedJournals}
          onTransition={(entry, next, note) =>
            void handleTransition(entry, next, note)
          }
        />
      </div>
    </div>
  );
}

/** Debit notes already issued, so a demo approval does not reuse a number. */
function countWithDebitNote(returns: PurchaseReturn[]): number {
  return returns.filter((entry) => entry.debitNoteNumber !== null).length;
}
