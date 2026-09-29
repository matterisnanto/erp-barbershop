"use client";

import { useState } from "react";
import {
  Ban,
  CheckCheck,
  FileText,
  ImageIcon,
  Loader2,
  Receipt,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  RETURN_REASON_META,
  RETURN_STATUS_META,
  canApproveReturn,
  canRejectReturn,
} from "@/lib/supply-chain/rules";
import type { JournalPreview, PurchaseReturn } from "@/lib/supply-chain/types";
import { formatDate, formatRupiah } from "@/lib/utils";

interface PurchaseReturnPanelProps {
  returns: PurchaseReturn[];
  isDemo: boolean;
  busyId: string | null;
  postedJournals: Record<string, JournalPreview>;
  onTransition: (
    entry: PurchaseReturn,
    next: "APPROVED" | "REJECTED" | "SHIPPED" | "COMPLETED",
    reviewNote: string,
  ) => void;
}

export function PurchaseReturnPanel({
  returns,
  busyId,
  onTransition,
}: PurchaseReturnPanelProps) {
  const [reviewNote] = useState("");

  if (returns.length === 0) {
    return (
      <section className="glass-card p-4 sm:p-5">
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
    <section className="glass-card space-y-2 sm:space-y-4 p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Receipt className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Daftar Retur Pembelian
        </h2>
        <Badge variant="glass">{returns.length} dokumen</Badge>
      </div>

      {/* ── Mobile: Stacked Cards ────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2.5 sm:hidden">
        {returns.map((entry) => {
          const meta = RETURN_STATUS_META[entry.status];
          const reason = RETURN_REASON_META[entry.reason];
          const busy = busyId === entry.id;

          return (
            <article
              key={`mobile-${entry.id}`}
              className="space-y-2.5 rounded-2xl border border-white/15 bg-white/5 p-3.5 dark:border-white/10"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-white">
                  {entry.returnNumber}
                </p>
                <Badge variant={meta.variant}>{meta.label}</Badge>
              </div>

              <div className="space-y-1">
                <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                  {entry.vendorName}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  PO {entry.poNumber}
                </p>
                <Badge variant="glass">{reason.label}</Badge>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-xs sm:text-sm font-bold text-primary tabular-nums">
                  {formatRupiah(entry.totalRefundAmount)}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {formatDate(entry.createdAt)}
                </p>
              </div>

              {entry.debitNoteNumber ? (
                <Badge variant="cyan">
                  <FileText className="h-3 w-3" />
                  {entry.debitNoteNumber}
                </Badge>
              ) : null}

              <div className="space-y-1">
                {entry.lines.map((line) => (
                  <div
                    key={`${entry.id}-mob-${line.productId}`}
                    className="flex items-center justify-between gap-2 text-[10px]"
                  >
                    <span className="truncate text-slate-600 dark:text-slate-400">
                      {line.productName}
                    </span>
                    <span className="shrink-0 tabular-nums text-slate-700 dark:text-slate-200">
                      {line.quantity}× {formatRupiah(line.unitCost)}
                    </span>
                  </div>
                ))}
              </div>

              {entry.notes ? (
                <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[10px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {entry.notes}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                {entry.proofPhotoUrl ? (
                  <a
                    href={entry.proofPhotoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-slate-800 transition-colors hover:bg-white/20 dark:text-white"
                  >
                    <ImageIcon className="h-3 w-3" />
                    Foto
                  </a>
                ) : null}

                {canApproveReturn(entry.status) ? (
                  <Button type="button" variant="glass" size="sm" disabled={busy}
                    onClick={() => onTransition(entry, "APPROVED", reviewNote.trim())}
                    className="h-8 text-[10px]"
                  >
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
                    Setujui
                  </Button>
                ) : null}

                {canRejectReturn(entry.status) ? (
                  <Button type="button" variant="glass" size="sm" disabled={busy}
                    onClick={() => onTransition(entry, "REJECTED", reviewNote.trim())}
                    className="h-8 text-[10px] text-slate-900 dark:text-white"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Tolak
                  </Button>
                ) : null}

                {entry.status === "APPROVED" ? (
                  <Button type="button" variant="glass" size="sm" disabled={busy}
                    onClick={() => onTransition(entry, "SHIPPED", reviewNote.trim())}
                    className="h-8 text-[10px] text-slate-900 dark:text-white"
                  >
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Truck className="h-3.5 w-3.5" />}
                    Kirim
                  </Button>
                ) : null}

                {entry.status === "SHIPPED" ? (
                  <Button type="button" variant="glass" size="sm" disabled={busy}
                    onClick={() => onTransition(entry, "COMPLETED", reviewNote.trim())}
                    className="h-8 text-[10px] text-slate-900 dark:text-white"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Selesai
                  </Button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      {/* ── Desktop: Data Table ──────────────────────────────────────────────── */}
      <div className="hidden sm:block w-full overflow-x-auto rounded-lg border border-white/15 dark:border-white/10">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 bg-white/5 dark:bg-white/5">
              <th className="px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400">Nomor RTV</th>
              <th className="px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400">Supplier</th>
              <th className="px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400">PO Acuan</th>
              <th className="px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400">Alasan</th>
              <th className="px-3 py-2.5 text-right font-medium text-slate-500 dark:text-slate-400">Nilai</th>
              <th className="px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400">Status</th>
              <th className="px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400">Tanggal</th>
              <th className="px-3 py-2.5 text-right font-medium text-slate-500 dark:text-slate-400">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {returns.map((entry) => {
              const meta = RETURN_STATUS_META[entry.status];
              const reason = RETURN_REASON_META[entry.reason];
              const busy = busyId === entry.id;

              return (
                <tr key={`desktop-${entry.id}`} className="group hover:bg-white/5 dark:hover:bg-white/5">
                  <td className="px-3 py-2.5">
                    <div className="space-y-0.5">
                      <p className="font-mono font-semibold text-slate-900 dark:text-white">
                        {entry.returnNumber}
                      </p>
                      {entry.debitNoteNumber ? (
                        <Badge variant="cyan" className="text-[9px]">
                          <FileText className="h-2.5 w-2.5" />
                          {entry.debitNoteNumber}
                        </Badge>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 max-w-[140px] truncate text-slate-700 dark:text-slate-300">
                    {entry.vendorName}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">{entry.poNumber}</td>
                  <td className="px-3 py-2.5"><Badge variant="glass">{reason.label}</Badge></td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatRupiah(entry.totalRefundAmount)}
                  </td>
                  <td className="px-3 py-2.5"><Badge variant={meta.variant}>{meta.label}</Badge></td>
                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">{formatDate(entry.createdAt)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {canApproveReturn(entry.status) ? (
                        <Button type="button" variant="glass" size="sm" disabled={busy}
                          onClick={() => onTransition(entry, "APPROVED", reviewNote.trim())} className="h-8">
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
                          <span className="hidden lg:inline">Setujui</span>
                        </Button>
                      ) : null}
                      {canRejectReturn(entry.status) ? (
                        <Button type="button" variant="glass" size="sm" disabled={busy}
                          onClick={() => onTransition(entry, "REJECTED", reviewNote.trim())}
                          className="h-8 text-slate-900 dark:text-white">
                          <Ban className="h-3.5 w-3.5" />
                          <span className="hidden lg:inline">Tolak</span>
                        </Button>
                      ) : null}
                      {entry.status === "APPROVED" ? (
                        <Button type="button" variant="glass" size="sm" disabled={busy}
                          onClick={() => onTransition(entry, "SHIPPED", reviewNote.trim())}
                          className="h-8 text-slate-900 dark:text-white">
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Truck className="h-3.5 w-3.5" />}
                          <span className="hidden lg:inline">Kirim</span>
                        </Button>
                      ) : null}
                      {entry.status === "SHIPPED" ? (
                        <Button type="button" variant="glass" size="sm" disabled={busy}
                          onClick={() => onTransition(entry, "COMPLETED", reviewNote.trim())}
                          className="h-8 text-slate-900 dark:text-white">
                          <CheckCheck className="h-3.5 w-3.5" />
                          <span className="hidden lg:inline">Selesai</span>
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
