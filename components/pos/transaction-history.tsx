"use client";

import { CloudOff, Printer, Receipt, RotateCcw, ShieldAlert, Undo2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { LocalTransaction } from "@/lib/pos/types";
import { formatRupiah } from "@/lib/utils";

interface TransactionHistoryProps {
  transactions: LocalTransaction[];
  /** Void/refund need the server to verify the manager PIN. */
  canVoidOnline: boolean;
  isOnline: boolean;
  /** Whether the current role has direct permission for void. */
  canVoid?: boolean;
  /** Whether the current role has direct permission for refund. */
  canRefund?: boolean;
  onVoid: (transaction: LocalTransaction) => void;
  onRefund: (transaction: LocalTransaction) => void;
  onReprint: (transaction: LocalTransaction) => void;
}

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

const STATUS_VARIANT = {
  COMPLETED: "success",
  VOID: "danger",
  REFUNDED: "warning",
} as const;

/** Today's sales for this branch, with the fraud-control actions. */
export function TransactionHistory({
  transactions,
  canVoidOnline,
  isOnline,
  canVoid = true,
  canRefund = true,
  onVoid,
  onRefund,
  onReprint,
}: TransactionHistoryProps) {
  const blockingReason = canVoidOnline
    ? !isOnline
      ? "Void/Refund memerlukan koneksi untuk verifikasi PIN manager."
      : null
    : null;
  const actionsDisabled = canVoidOnline && !isOnline;

  return (
    <section className="glass-card space-y-2.5 p-2.5 sm:space-y-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Receipt className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Transaksi Hari Ini
          <Badge variant="glass">{transactions.length}</Badge>
        </h2>
        {blockingReason ? (
          <p className="text-[11px] text-amber-700 dark:text-amber-200">
            {blockingReason}
          </p>
        ) : null}
      </div>

      {transactions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/25 py-8 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
          Belum ada transaksi hari ini.
        </p>
      ) : (
        <div className="space-y-2">
          {transactions.map((transaction) => (
            <div
              key={transaction.offlineGuid}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-white/5 p-2.5 dark:border-white/10 sm:gap-3 sm:rounded-2xl sm:p-3"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                {formatTime(transaction.createdAt)}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                  {transaction.invoiceNumber ??
                    `REF-LOKAL-${transaction.offlineGuid.slice(0, 8).toUpperCase()}`}
                </p>
                <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                  {transaction.items.length} item · {transaction.paymentMethod}
                  {transaction.approvedByManagerName
                    ? ` · otorisasi ${transaction.approvedByManagerName}`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={STATUS_VARIANT[transaction.status]}>
                  {transaction.status}
                </Badge>
                {transaction.synced === 1 ? (
                  <Badge variant="glass">Synced</Badge>
                ) : (
                  <Badge variant="warning">
                    <CloudOff className="h-3 w-3" />
                    Lokal
                  </Badge>
                )}
              </div>

              <span className="w-24 text-right text-sm font-semibold text-slate-900 dark:text-white">
                {formatRupiah(transaction.finalAmount)}
              </span>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Cetak ulang struk"
                  onClick={() => onReprint(transaction)}
                >
                  <Printer className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={canVoid ? "Void transaksi" : "Void transaksi (butuh otorisasi supervisor)"}
                  title={canVoid ? undefined : "Membutuhkan otorisasi supervisor"}
                  disabled={transaction.status !== "COMPLETED" || actionsDisabled}
                  onClick={() => onVoid(transaction)}
                >
                  <Undo2 className="h-4 w-4" />
                  {!canVoid && <ShieldAlert className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 text-amber-500" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={canRefund ? "Refund transaksi" : "Refund transaksi (butuh otorisasi supervisor)"}
                  title={canRefund ? undefined : "Membutuhkan otorisasi supervisor"}
                  disabled={transaction.status !== "COMPLETED" || actionsDisabled}
                  onClick={() => onRefund(transaction)}
                >
                  <RotateCcw className="h-4 w-4" />
                  {!canRefund && <ShieldAlert className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 text-amber-500" />}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-500">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Setiap Void, Refund, dan diskon manual di atas 10% wajib otorisasi PIN
        manager dan dicatat ke tabel audit_logs.
      </p>
    </section>
  );
}
