"use client";

import { useState } from "react";
import {
  ArrowRightLeft,
  Boxes,
  CheckCheck,
  Eye,
  FileDown,
  Loader2,
  PackageCheck,
  Send,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PO_STATUS_META,
  canIssuePo,
  canReceivePo,
} from "@/lib/supply-chain/rules";
import type { PurchaseOrder } from "@/lib/supply-chain/types";
import { formatDate, formatRupiah } from "@/lib/utils";

interface PurchaseOrderPanelProps {
  orders: PurchaseOrder[];
  isDemo: boolean;
  busyId: string | null;
  onIssue: (order: PurchaseOrder) => void;
  onReceive: (
    order: PurchaseOrder,
    receipts: { itemId: string; quantity: number }[],
  ) => void;
}

/**
 * Purchase orders: mobile stacked cards + desktop data table.
 */
export function PurchaseOrderPanel({
  orders,
  isDemo,
  busyId,
  onIssue,
  onReceive,
}: PurchaseOrderPanelProps) {
  const [receivingId, setReceivingId] = useState<string | null>(null);
  const [receiptQty, setReceiptQty] = useState<Record<string, string>>({});

  function startReceiving(order: PurchaseOrder) {
    const initial: Record<string, string> = {};
    for (const line of order.lines) {
      initial[line.id] = `${Math.max(line.quantity - line.receivedQty, 0)}`;
    }
    setReceiptQty(initial);
    setReceivingId(order.id);
  }

  function submitReceipt(order: PurchaseOrder) {
    const receipts = order.lines.map((line) => ({
      itemId: line.id,
      quantity: Number.parseInt(receiptQty[line.id] ?? "0", 10) || 0,
    }));
    onReceive(order, receipts);
    setReceivingId(null);
    setReceiptQty({});
  }

  if (orders.length === 0) {
    return (
      <section className="glass-card p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Boxes className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Purchase Order
        </h2>
        <p className="mt-3 rounded-2xl border border-dashed border-white/25 py-8 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
          Belum ada Purchase Order di cabang ini.
        </p>
      </section>
    );
  }

  return (
    <section className="glass-card space-y-2 sm:space-y-4 p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Boxes className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Purchase Order
        </h2>
        <Badge variant="glass">{orders.length} dokumen</Badge>
      </div>

      {/* Mobile: Stacked Cards */}
      <div className="flex flex-col gap-2.5 sm:hidden">
        {orders.map((order) => {
          const meta = PO_STATUS_META[order.status];
          const busy = busyId === order.id || busyId === `receive-${order.id}`;
          const isReceiving = receivingId === order.id;
          const itemCount = order.lines.length;

          return (
            <article
              key={order.id}
              className="space-y-2.5 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
                  {order.poNumber}
                </p>
                <Badge variant={meta.variant} className="shrink-0 text-[10px]">
                  {meta.label}
                </Badge>
              </div>
              <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                <div className="flex items-center justify-between">
                  <span className="truncate">{order.vendorName}</span>
                  <span className="shrink-0 tabular-nums">
                    {itemCount} item{itemCount !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="tabular-nums">{formatDate(order.createdAt)}</span>
                  <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatRupiah(order.totalAmount)}
                  </span>
                </div>
              </div>
              {isReceiving ? (
                <div className="space-y-2 rounded-xl border border-cyan-400/25 bg-cyan-400/10 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-cyan-800 dark:text-cyan-200">
                    Penerimaan Barang
                  </p>
                  {order.lines.map((line) => {
                    const remaining = line.quantity - line.receivedQty;
                    return (
                      <div key={line.id} className="space-y-1">
                        <span className="text-[10px] text-cyan-900 dark:text-cyan-100">
                          {line.productName} · sisa {remaining}
                        </span>
                        <Input
                          value={receiptQty[line.id] ?? ""}
                          onChange={(event) =>
                            setReceiptQty((current) => ({ ...current, [line.id]: event.target.value }))
                          }
                          inputMode="numeric"
                          disabled={remaining <= 0}
                          aria-label={`Jumlah diterima ${line.productName}`}
                          className="h-10 text-xs"
                        />
                      </div>
                    );
                  })}
                  <div className="flex gap-2">
                    <Button type="button" size="sm" disabled={busy} onClick={() => submitReceipt(order)} className="h-10 flex-1">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
                      Simpan
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-10" onClick={() => setReceivingId(null)}>
                      Batal
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button type="button" variant="ghost" size="sm" className="h-9 flex-1 text-[11px]">
                    <Eye className="h-3.5 w-3.5" />
                    Detail
                  </Button>
                  {canIssuePo(order.status) ? (
                    <Button type="button" variant="glass" size="sm" disabled={busy} onClick={() => onIssue(order)}
                      className="h-9 flex-1 text-[11px] text-slate-900 dark:text-white">
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      Setujui
                    </Button>
                  ) : null}
                  {canReceivePo(order.status) ? (
                    <Button type="button" size="sm" disabled={busy} onClick={() => startReceiving(order)} className="h-9 flex-1 text-[11px]">
                      <PackageCheck className="h-3.5 w-3.5" />
                      Terima
                    </Button>
                  ) : null}
                  <Button type="button" variant="ghost" size="sm" className="h-9 text-[11px]">
                    <FileDown className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
              {isDemo && !isReceiving ? (
                <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-500">
                  Mode demo: perubahan tidak dikirim ke server.
                </p>
              ) : null}
            </article>
          );
        })}
      </div>

      {/* Desktop: Data Table */}
      <div className="hidden sm:block w-full overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <th className="pb-2 pr-3 font-medium">No. PO</th>
              <th className="pb-2 px-3 font-medium">Tanggal</th>
              <th className="pb-2 px-3 font-medium">Vendor</th>
              <th className="pb-2 px-3 font-medium text-right">Item</th>
              <th className="pb-2 px-3 font-medium text-right">Total</th>
              <th className="pb-2 px-3 font-medium">Status</th>
              <th className="pb-2 pl-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {orders.map((order) => {
              const meta = PO_STATUS_META[order.status];
              const busy = busyId === order.id || busyId === `receive-${order.id}`;
              const isReceiving = receivingId === order.id;
              const outstanding = order.lines.reduce(
                (sum, line) => sum + Math.max(line.quantity - line.receivedQty, 0),
                0,
              );

              return (
                <tr key={order.id} className="text-slate-900 dark:text-white">
                  <td className="py-2.5 pr-3 font-mono font-semibold whitespace-nowrap">
                    {order.poNumber}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="truncate max-w-[140px] block">{order.vendorName}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{order.lines.length}</td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap">
                    {formatRupiah(order.totalAmount)}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge variant={meta.variant} className="text-[10px]">{meta.label}</Badge>
                  </td>
                  <td className="py-2.5 pl-3">
                    {isReceiving ? (
                      <div className="space-y-2 min-w-[200px]">
                        {order.lines.map((line) => {
                          const remaining = line.quantity - line.receivedQty;
                          return (
                            <div key={line.id} className="grid items-center gap-2 grid-cols-[1.5fr_auto]">
                              <span className="text-[11px] text-cyan-900 dark:text-cyan-100">
                                {line.productName} <span className="text-cyan-700/80 dark:text-cyan-100/70">· sisa {remaining}</span>
                              </span>
                              <Input
                                value={receiptQty[line.id] ?? ""}
                                onChange={(event) => setReceiptQty((current) => ({ ...current, [line.id]: event.target.value }))}
                                inputMode="numeric"
                                disabled={remaining <= 0}
                                aria-label={`Jumlah diterima ${line.productName}`}
                                className="h-10 w-28"
                              />
                            </div>
                          );
                        })}
                        <div className="flex gap-2">
                          <Button type="button" size="sm" disabled={busy} onClick={() => submitReceipt(order)}>
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
                            Simpan
                          </Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => setReceivingId(null)}>
                            Batal
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5 justify-end">
                        {canIssuePo(order.status) ? (
                          <Button type="button" variant="glass" size="sm" disabled={busy} onClick={() => onIssue(order)}
                            className="text-slate-900 dark:text-white">
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            Kirim ke Vendor
                          </Button>
                        ) : null}
                        {canReceivePo(order.status) ? (
                          <Button type="button" size="sm" disabled={busy} onClick={() => startReceiving(order)}>
                            <PackageCheck className="h-4 w-4" />
                            Terima Barang
                          </Button>
                        ) : null}
                        {order.status === "RECEIVED" ? (
                          <Badge variant="success">
                            <CheckCheck className="h-3 w-3" />
                            Stok bertambah
                          </Badge>
                        ) : null}
                        {outstanding > 0 && order.status === "ORDERED" ? (
                          <span className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <ArrowRightLeft className="h-3 w-3" />
                            {outstanding} unit menunggu
                          </span>
                        ) : null}
                      </div>
                    )}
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
