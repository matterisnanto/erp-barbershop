"use client";

import {
  Coins,
  Minus,
  Percent,
  Plus,
  Scissors,
  ShieldAlert,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CartLine, CartTotals, PosBarber } from "@/lib/pos/types";
import { formatRupiah } from "@/lib/utils";

interface MobileCartSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: CartLine[];
  totals: CartTotals;
  barbers: PosBarber[];
  defaultBarberId: string;
  onDefaultBarberChange: (barberId: string) => void;
  onLineBarberChange: (lineId: string, barberId: string) => void;
  onIncrement: (lineId: string) => void;
  onDecrement: (lineId: string) => void;
  onRemove: (lineId: string) => void;
  manualDiscountPercent: number;
  onManualDiscountChange: (percent: number) => void;
  discountAuthorizationName: string | null;
  onRequestManualDiscount: (percent: number) => void;
  onClear: () => void;
  onCheckout: () => void;
}

export function MobileCartSheet({
  open, onOpenChange, lines, totals, barbers,
  defaultBarberId, onDefaultBarberChange, onLineBarberChange,
  onIncrement, onDecrement, onRemove,
  manualDiscountPercent, onManualDiscountChange,
  discountAuthorizationName, onRequestManualDiscount,
  onClear, onCheckout,
}: MobileCartSheetProps) {
  const needsAuth = manualDiscountPercent > 10;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="fixed bottom-0 left-0 right-0 top-auto z-50 w-full max-w-none translate-x-0 translate-y-0 rounded-t-2xl border-t border-white/20 p-0 sm:hidden data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/15 bg-slate-900/95 px-4 py-3 backdrop-blur-xl dark:bg-black/90">
          <DialogHeader className="flex-row items-center gap-2 space-y-0">
            <ShoppingCart className="h-4 w-4 text-cyan-400" />
            <DialogTitle className="text-sm font-semibold text-white">Keranjang</DialogTitle>
            <Badge variant="glass" className="text-[10px]">{totals.itemCount} item</Badge>
          </DialogHeader>
          <div className="flex items-center gap-2">
            {lines.length > 0 ? (
              <Button type="button" variant="ghost" size="sm" onClick={onClear} className="h-8 text-[11px] text-red-400">
                <Trash2 className="h-3 w-3" /> Kosongkan
              </Button>
            ) : null}
            <button type="button" onClick={() => onOpenChange(false)} className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="max-h-[60vh] overflow-y-auto px-4 py-3">
          <div className="mb-3 space-y-1.5">
            <Label className="text-[11px] text-slate-400">Default Barber</Label>
            <select value={defaultBarberId} onChange={(e) => onDefaultBarberChange(e.target.value)} className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-white">
              {barbers.map((b) => (<option key={b.id} value={b.id}>{b.name}</option>))}
            </select>
          </div>
          {lines.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <Scissors className="h-6 w-6 text-slate-500" />
              <p className="text-xs text-slate-400">Keranjang kosong.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {lines.map((line) => (
                <div key={line.lineId} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-white">{line.name}</p>
                    <p className="text-[10px] text-slate-400">{formatRupiah(line.price)}</p>
                    {barbers.length > 1 ? (
                      <select value={line.barberId ?? defaultBarberId} onChange={(e) => onLineBarberChange(line.lineId, e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-slate-300">
                        {barbers.map((b) => (<option key={b.id} value={b.id}>{b.name}</option>))}
                      </select>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => onDecrement(line.lineId)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/10 text-white"><Minus className="h-3 w-3" /></button>
                    <span className="w-6 text-center text-xs font-semibold text-white">{line.quantity}</span>
                    <button type="button" onClick={() => onIncrement(line.lineId)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/10 text-white"><Plus className="h-3 w-3" /></button>
                  </div>
                  <span className="w-20 text-right text-xs font-semibold text-white">{formatRupiah(line.price * line.quantity)}</span>
                  <button type="button" onClick={() => onRemove(line.lineId)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          )}
          {lines.length > 0 && (
            <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
              <div className="space-y-1">
                <Label className="text-[11px] text-slate-400">Diskon Manual (%)</Label>
                <Input type="number" min={0} max={50} value={manualDiscountPercent || ""} onChange={(e) => onManualDiscountChange(Number(e.target.value) || 0)} placeholder="0" className="h-9 text-xs" />
              </div>
              {needsAuth && !discountAuthorizationName && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-2.5">
                  <p className="flex items-start gap-2 text-[11px] text-amber-300"><ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" /> Diskon &gt;10% perlu otorisasi PIN manager.</p>
                  <Button type="button" size="sm" variant="glass" className="mt-2 w-full text-[11px] text-white" onClick={() => onRequestManualDiscount(manualDiscountPercent)}><ShieldAlert className="h-3 w-3" /> Minta Otorisasi</Button>
                </div>
              )}
              {discountAuthorizationName && (<Badge variant="success" className="text-[10px]">Diotorisasi: {discountAuthorizationName}</Badge>)}
            </div>
          )}
        </div>
        {lines.length > 0 && (
          <div className="sticky bottom-0 border-t border-white/15 bg-slate-900/95 px-4 py-3 backdrop-blur-xl dark:bg-black/90">
            <dl className="mb-3 space-y-1 text-xs">
              <div className="flex justify-between"><dt className="text-slate-400">Subtotal</dt><dd className="text-white">{formatRupiah(totals.subtotal)}</dd></div>
              {totals.discountAmount > 0 && (<div className="flex justify-between text-emerald-400"><dt>Diskon {totals.discountPercent}%</dt><dd>-{formatRupiah(totals.discountAmount)}</dd></div>)}
              <div className="flex justify-between"><dt className="text-slate-400">PB1</dt><dd className="text-white">{formatRupiah(totals.taxAmount)}</dd></div>
              <div className="flex justify-between border-t border-white/10 pt-1.5"><dt className="text-sm font-bold text-white">TOTAL</dt><dd className="text-sm font-bold text-white">{formatRupiah(totals.total)}</dd></div>
              <div className="flex justify-between"><dt className="flex items-center gap-1 text-[11px] text-slate-400"><Coins className="h-3 w-3" /> Komisi barber</dt><dd className="text-[11px] text-cyan-400">{formatRupiah(totals.commissionTotal)}</dd></div>
            </dl>
            <Button type="button" size="lg" className="h-12 w-full text-sm font-bold" disabled={lines.length === 0 || (needsAuth && !discountAuthorizationName)} onClick={() => { onOpenChange(false); onCheckout(); }}>
              <Percent className="h-4 w-4" /> Bayar Sekarang
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}