"use client";

import {
  BadgePercent,
  Coins,
  Percent,
  Scissors,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { EligiblePromo } from "@/lib/pos/promo";
import type { CartLine, CartTotals, PosBarber } from "@/lib/pos/types";
import { cn, formatRupiah } from "@/lib/utils";

interface CartPanelProps {
  lines: CartLine[];
  totals: CartTotals;
  barbers: PosBarber[];
  defaultBarberId: string;
  onDefaultBarberChange: (barberId: string) => void;
  onLineBarberChange: (lineId: string, barberId: string) => void;
  onIncrement: (lineId: string) => void;
  onDecrement: (lineId: string) => void;
  onRemove: (lineId: string) => void;
  promos: EligiblePromo[];
  activePromoCode: string | null;
  onPromoChange: (code: string | null) => void;
  manualDiscountPercent: number;
  onManualDiscountChange: (percent: number) => void;
  taxEnabled: boolean;
  onTaxEnabledChange: (enabled: boolean) => void;
  discountAuthorizationName: string | null;
  onRequestManualDiscount: (percent: number) => void;
  canApplyDiscount?: boolean;
  onClear: () => void;
  onCheckout: () => void;
  isTaxRate: number;
}

/** Cart sidebar: line editing, barber assignment, promo, totals, checkout. */
export function CartPanel({
  lines,
  totals,
  barbers,
  defaultBarberId,
  onDefaultBarberChange,
  onLineBarberChange,
  onIncrement,
  onDecrement,
  onRemove,
  promos,
  activePromoCode,
  onPromoChange,
  manualDiscountPercent,
  onManualDiscountChange,
  taxEnabled,
  onTaxEnabledChange,
  discountAuthorizationName,
  onRequestManualDiscount,
  canApplyDiscount = true,
  onClear,
  onCheckout,
  isTaxRate,
}: CartPanelProps) {
  const needsAuthorization = manualDiscountPercent > 10;

  return (
    <aside className="glass-panel flex max-h-[calc(100dvh-6rem)] sm:max-h-[calc(100vh-2rem)] flex-col gap-3 sm:gap-4 p-3 sm:p-4 xl:sticky xl:top-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <ShoppingCart className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Keranjang
          <Badge variant="glass">{totals.itemCount} item</Badge>
        </h2>
        {lines.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="text-red-600 dark:text-red-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Kosongkan
          </Button>
        ) : null}
      </div>

      <div className="space-y-3 overflow-y-auto pr-1">
        {lines.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/25 py-12 text-center dark:border-white/10">
            <Scissors className="h-6 w-6 text-slate-400" />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Keranjang masih kosong.
            </p>
            <p className="max-w-[16rem] text-xs text-slate-500 dark:text-slate-500">
              Pilih layanan atau produk di sebelah kiri untuk memulai transaksi.
            </p>
          </div>
        ) : (
          lines.map((line) => (
            <div key={line.lineId} className="glass-card space-y-2.5 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    {line.name}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {formatRupiah(line.price)} · komisi {line.commissionRate}%
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(line.lineId)}
                  aria-label={`Hapus ${line.name}`}
                  className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-white/20 hover:text-red-600 dark:hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {line.type === "SERVICE" || line.type === "RETAIL" ? (
                <Select
                  value={line.barberId ?? ""}
                  onChange={(event) => onLineBarberChange(line.lineId, event.target.value)}
                  className="h-9 text-xs"
                  aria-label={`Barber untuk ${line.name}`}
                >
                  <option value="">Tanpa barber (tanpa komisi)</option>
                  {barbers.map((barber) => (
                    <option key={barber.id} value={barber.id}>
                      {barber.name}
                    </option>
                  ))}
                </Select>
              ) : null}

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDecrement(line.lineId)}
                    className="glass-button grid h-8 w-8 place-items-center text-slate-900 dark:text-white"
                    aria-label="Kurangi jumlah"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-semibold text-slate-900 dark:text-white">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onIncrement(line.lineId)}
                    className="glass-button grid h-8 w-8 place-items-center text-slate-900 dark:text-white"
                    aria-label="Tambah jumlah"
                  >
                    +
                  </button>
                </div>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatRupiah(line.price * line.quantity)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="space-y-4 border-t border-white/20 pt-4 dark:border-white/10">
        <div className="space-y-2">
          <Label htmlFor="default-barber">Barber Bertugas (default)</Label>
          <Select
            id="default-barber"
            value={defaultBarberId}
            onChange={(event) => onDefaultBarberChange(event.target.value)}
          >
            <option value="">Pilih nanti per item</option>
            {barbers.map((barber) => (
              <option key={barber.id} value={barber.id}>
                {barber.name} · {barber.specialty}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-1.5">
            <Sparkles className="h-3 w-3" />
            Promo Tersedia
          </Label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onPromoChange(null)}
              className={cn(
                "rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors",
                activePromoCode === null
                  ? "border-cyan-400/60 bg-cyan-400/20 text-slate-900 dark:text-white"
                  : "border-white/20 bg-white/10 text-slate-700 hover:bg-white/25 dark:border-white/10 dark:text-slate-200",
              )}
            >
              Tanpa promo
            </button>
            {promos.map((promo) => (
              <button
                key={promo.rule.code}
                type="button"
                title={promo.rule.description}
                onClick={() => onPromoChange(promo.rule.code)}
                className={cn(
                  "rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  activePromoCode === promo.rule.code
                    ? "border-cyan-400/60 bg-cyan-400/20 text-slate-900 dark:text-white"
                    : "border-white/20 bg-white/10 text-slate-700 hover:bg-white/25 dark:border-white/10 dark:text-slate-200",
                )}
              >
                {promo.rule.label}
              </button>
            ))}
          </div>
          {promos.length === 0 && lines.length > 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-500">
              Belum ada promo yang memenuhi syarat untuk keranjang ini.
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="manual-discount" className="flex items-center gap-1.5">
              <BadgePercent className="h-3 w-3" />
              Diskon Manual (%)
            </Label>
            <input
              id="manual-discount"
              type="number"
              min={0}
              max={100}
              step={1}
              value={manualDiscountPercent}
              disabled={!canApplyDiscount}
              title={canApplyDiscount ? undefined : "Akses terbatas untuk role Anda"}
              onChange={(event) => {
                const next = Number.parseInt(event.target.value || "0", 10);
                onManualDiscountChange(Number.isNaN(next) ? 0 : Math.min(100, Math.max(0, next)));
              }}
              className="glass-input h-10 w-full px-3 text-sm text-slate-900 outline-none dark:text-white disabled:opacity-40 disabled:cursor-not-allowed"
            />
          </div>
          <div className="space-y-2">
            <Label>PB1 ({(isTaxRate * 100).toFixed(0)}%)</Label>
            <button
              type="button"
              onClick={() => onTaxEnabledChange(!taxEnabled)}
              className={cn(
                "glass-input flex h-10 w-full items-center justify-between px-3 text-sm font-medium",
                taxEnabled ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400",
              )}
            >
              {taxEnabled ? "Dikenakan" : "Tanpa pajak"}
              <span
                className={cn(
                  "relative h-5 w-9 rounded-full transition-colors",
                  taxEnabled ? "bg-cyan-500/70" : "bg-white/25",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all",
                    taxEnabled ? "left-[18px]" : "left-0.5",
                  )}
                />
              </span>
            </button>
          </div>
        </div>

        {needsAuthorization ? (
          <div className="space-y-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-700 dark:text-amber-200">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Diskon manual di atas 10% wajib otorisasi PIN manager.
            </p>
            {discountAuthorizationName ? (
              <Badge variant="success">
                Diotorisasi: {discountAuthorizationName}
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="glass"
                className="w-full text-slate-900 dark:text-white"
                onClick={() => onRequestManualDiscount(manualDiscountPercent)}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Minta Otorisasi Manager
              </Button>
            )}
          </div>
        ) : null}

        <dl className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-slate-600 dark:text-slate-400">Subtotal</dt>
            <dd className="font-medium text-slate-900 dark:text-white">
              {formatRupiah(totals.subtotal)}
            </dd>
          </div>
          {totals.discountAmount > 0 ? (
            <div className="flex items-center justify-between">
              <dt className="text-slate-600 dark:text-slate-400">
                Diskon {totals.discountPercent}%
                {totals.promoCode ? ` · ${totals.promoCode}` : ""}
              </dt>
              <dd className="font-medium text-emerald-600 dark:text-emerald-300">
                -{formatRupiah(totals.discountAmount)}
              </dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between">
            <dt className="text-slate-600 dark:text-slate-400">PB1</dt>
            <dd className="font-medium text-slate-900 dark:text-white">
              {formatRupiah(totals.taxAmount)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-white/20 pt-2 dark:border-white/10">
            <dt className="text-sm font-semibold text-slate-900 dark:text-white">
              TOTAL
            </dt>
            <dd className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {formatRupiah(totals.total)}
            </dd>
          </div>
          <div className="flex items-center justify-between text-xs">
            <dt className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
              <Coins className="h-3 w-3" />
              Komisi barber
            </dt>
            <dd className="font-medium text-cyan-700 dark:text-cyan-300">
              {formatRupiah(totals.commissionTotal)}
            </dd>
          </div>
        </dl>

        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={lines.length === 0 || (needsAuthorization && !discountAuthorizationName)}
          onClick={onCheckout}
        >
          <Percent className="h-4 w-4" />
          Bayar Sekarang
        </Button>

        {needsAuthorization && !discountAuthorizationName ? (
          <p className="text-center text-[11px] text-amber-700 dark:text-amber-200">
            Selesaikan otorisasi manager untuk melanjutkan.
          </p>
        ) : null}
      </div>
    </aside>
  );
}
