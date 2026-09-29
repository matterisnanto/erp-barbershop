"use client";

import { useState } from "react";
import {
  Ban,
  BookOpenCheck,
  CheckCheck,
  FileText,
  ImageIcon,
  Loader2,
  Receipt,
  Truck,
} from "lucide-react";

import { JournalPreviewCard } from "@/components/supply-chain/journal-preview-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildReturnJournalPreview } from "@/lib/supply-chain/journal";
import {
  RETURN_FLOW,
  RETURN_REASON_META,
  RETURN_STATUS_META,
  canApproveReturn,
  canRejectReturn,
  flowStepIndex,
} from "@/lib/supply-chain/rules";
import type { JournalPreview, PurchaseReturn } from "@/lib/supply-chain/types";
import { formatDate, formatRupiah } from "@/lib/utils";

interface PurchaseReturnPanelProps {
  returns: PurchaseReturn[];
  isDemo: boolean;
  /** Return id currently mid-request. */
  busyId: string | null;
  /** Posted journal read back from the database, keyed by return id. */
  postedJournals: Record<string, JournalPreview>;
  onTransition: (
    entry: PurchaseReturn,
    next: "APPROVED" | "REJECTED" | "SHIPPED" | "COMPLETED",
    reviewNote: string,
  ) => void;
}

/**
 * The return register.
 *
 * Approval is the only step with consequences: stock leaves the branch, a debit
 * note number is issued and the journal is posted. That is why the journal —
 * the actual entry, or the one about to be created — is shown next to the
 * button rather than buried behind a detail screen.
 */
export function PurchaseReturnPanel({
  returns,
  isDemo,
  busyId,
  postedJournals,
  onTransition,
}: PurchaseReturnPanelProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  if (returns.length === 0) {
    return (
      <section className="glass-card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Receipt className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Daftar Retur Pembelian
        </h2>
        <p className="mt-3 rounded-2xl border border-dashed border-white/25 py-8 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
          Belum ada pengajuan retur di cabang ini.
        </p>
      </section>
    );
  }

  return (
    <section className="glass-card space-y-2 sm:space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Receipt className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Daftar Retur Pembelian
        </h2>
        <Badge variant="glass">{returns.length} dokumen</Badge>
      </div>

      <div className="space-y-3">
        {returns.map((entry) => {
          const meta = RETURN_STATUS_META[entry.status];
          const reason = RETURN_REASON_META[entry.reason];
          const busy = busyId === entry.id;
          const isOpen = openId === entry.id;
          const stepIndex = flowStepIndex(RETURN_FLOW, entry.status);

          const preview =
            postedJournals[entry.id] ??
            (entry.lines.length > 0
              ? buildReturnJournalPreview({
                  returnNumber: entry.returnNumber,
                  debitNoteNumber: entry.debitNoteNumber,
                  lines: entry.lines,
                })
              : null);

          return (
            <article
              key={entry.id}
              className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 dark:border-white/10"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {entry.returnNumber}
                    </p>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                    {entry.debitNoteNumber ? (
                      <Badge variant="cyan">
                        <FileText className="h-3 w-3" />
                        {entry.debitNoteNumber}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                    {entry.vendorName} · PO {entry.poNumber} ·{" "}
                    {formatDate(entry.createdAt)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {reason.label} · {entry.lines.length} baris
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatRupiah(entry.totalRefundAmount)}
                  </p>
                  <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    nilai retur
                  </p>
                </div>
              </div>

              {/* Pipeline */}
              <div className="flex flex-wrap items-center gap-1.5">
                {RETURN_FLOW.map((step, index) => {
                  const reached = stepIndex >= index && stepIndex !== -1;
                  const failed = entry.status === "REJECTED";

                  return (
                    <span
                      key={step}
                      className={
                        failed
                          ? "rounded-full border border-red-400/25 bg-red-400/10 px-2.5 py-0.5 text-[10px] font-medium text-red-700 dark:text-red-200"
                          : reached
                            ? "rounded-full border border-cyan-400/30 bg-cyan-400/15 px-2.5 py-0.5 text-[10px] font-medium text-cyan-800 dark:text-cyan-200"
                            : "rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400"
                      }
                    >
                      {RETURN_STATUS_META[step].label}
                    </span>
                  );
                })}
                {entry.status === "REJECTED" ? (
                  <Badge variant="danger">
                    <Ban className="h-3 w-3" />
                    Ditolak
                  </Badge>
                ) : null}
              </div>

              <div className="space-y-1">
                {entry.lines.map((line) => (
                  <div
                    key={`${entry.id}-${line.productId}`}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="truncate text-slate-600 dark:text-slate-400">
                      {line.productName}{" "}
                      <span className="font-mono text-[10px] text-slate-500">
                        {line.sku}
                      </span>
                    </span>
                    <span className="tabular-nums text-slate-700 dark:text-slate-200">
                      {line.quantity} × {formatRupiah(line.unitCost)} ={" "}
                      {formatRupiah(line.totalCost)}
                    </span>
                  </div>
                ))}
              </div>

              {entry.notes ? (
                <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {entry.notes}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                {entry.proofPhotoUrl ? (
                  <a
                    href={entry.proofPhotoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-800 transition-colors hover:bg-white/20 dark:text-white"
                  >
                    <ImageIcon className="h-3 w-3" />
                    Lihat foto bukti
                  </a>
                ) : (
                  <Badge variant="glass">
                    <ImageIcon className="h-3 w-3" />
                    {isDemo ? "Foto tidak disimpan di mode demo" : "Foto tidak tersedia"}
                  </Badge>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setOpenId(isOpen ? null : entry.id)}
                >
                  <BookOpenCheck className="h-4 w-4" />
                  {isOpen ? "Sembunyikan jurnal" : "Lihat jurnal"}
                </Button>

                {canApproveReturn(entry.status) ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      onTransition(entry, "APPROVED", reviewNote.trim())
                    }
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCheck className="h-4 w-4" />
                    )}
                    Setujui &amp; Terbitkan Nota Debet
                  </Button>
                ) : null}

                {canRejectReturn(entry.status) ? (
                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      onTransition(entry, "REJECTED", reviewNote.trim())
                    }
                    className="text-slate-900 dark:text-white"
                  >
                    <Ban className="h-4 w-4" />
                    Tolak
                  </Button>
                ) : null}

                {entry.status === "APPROVED" ? (
                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    disabled={busy}
                    onClick={() => onTransition(entry, "SHIPPED", reviewNote.trim())}
                    className="text-slate-900 dark:text-white"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Truck className="h-4 w-4" />
                    )}
                    Kirim ke Vendor
                  </Button>
                ) : null}

                {entry.status === "SHIPPED" ? (
                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      onTransition(entry, "COMPLETED", reviewNote.trim())
                    }
                    className="text-slate-900 dark:text-white"
                  >
                    <CheckCheck className="h-4 w-4" />
                    Tandai Selesai
                  </Button>
                ) : null}
              </div>

              {isOpen ? (
                <div className="space-y-2">
                  <JournalPreviewCard
                    preview={preview}
                    isPosted={Boolean(postedJournals[entry.id])}
                    emptyMessage="Jurnal akan dibuat otomatis saat retur disetujui: Debit Utang Usaha, Kredit Persediaan Barang."
                  />
                  <Input
                    value={openId === entry.id ? reviewNote : ""}
                    onChange={(event) => setReviewNote(event.target.value)}
                    placeholder="Catatan review (opsional, masuk ke audit log)"
                    className="h-10"
                  />
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
