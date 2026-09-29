"use client";

import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  Banknote,
  CreditCard,
  Plus,
  QrCode,
  Split,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  computeChange,
  formatRupiahInput,
  sumSplits,
  validateSplits,
} from "@/lib/pos/pricing";
import {
  QRIS_MERCHANT,
  buildDynamicQrisPayload,
  describeQrisMerchant,
  isQrisConfigured,
} from "@/lib/pos/qris";
import { DEMO_CUSTOMERS, DEMO_SUBSCRIPTIONS } from "@/lib/crm/demo";
import { deductMembershipSession, isHappyHourActive } from "@/lib/crm/rules";
import { DEMO_HAPPY_HOUR_PROMOS } from "@/lib/crm/demo";
import type { CartTotals, PaymentSplit, TenderMethod } from "@/lib/pos/types";
import type { POSDiscountResult } from "@/lib/crm/types";
import { cn, formatRupiah } from "@/lib/utils";

interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  totals: CartTotals;
  /** Offline reference used as the QRIS bill number before sync. */
  reference: string;
  onConfirm: (input: {
    payments: PaymentSplit[];
    customerName: string;
    customerPhone: string;
  }) => void;
}

const METHODS: { id: TenderMethod | "SPLIT"; label: string; icon: typeof Banknote }[] = [
  { id: "CASH", label: "Tunai", icon: Banknote },
  { id: "QRIS", label: "QRIS Dinamis", icon: QrCode },
  { id: "EDC", label: "EDC Bank", icon: CreditCard },
  { id: "SPLIT", label: "Split Payment", icon: Split },
];

const QUICK_AMOUNTS = [50000, 100000, 150000, 200000, 500000];

export function CheckoutDialog({
  open,
  onOpenChange,
  totals,
  reference,
  onConfirm,
}: CheckoutDialogProps) {
  const [method, setMethod] = useState<TenderMethod | "SPLIT">("CASH");
  const [cashReceived, setCashReceived] = useState("");
  const [edcReference, setEdcReference] = useState("");
  const [splits, setSplits] = useState<PaymentSplit[]>([
    { method: "CASH", amount: 0 },
    { method: "QRIS", amount: 0 },
  ]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  // ── CRM Integration: membership & happy-hour discount ─────────────────────
  const [crmDiscount, setCrmDiscount] = useState<POSDiscountResult | null>(null);

  // Lookup membership when phone is entered
  useEffect(() => {
    if (!customerPhone || customerPhone.length < 8) { setCrmDiscount(null); return; }
    const clean = customerPhone.replace(/\D/g, "");
    const customer = DEMO_CUSTOMERS.find((c) => c.phone.replace(/\D/g, "").includes(clean));
    if (!customer) { setCrmDiscount(null); return; }
    const sub = DEMO_SUBSCRIPTIONS.find((s) => s.customerId === customer.id && s.status === "ACTIVE" && s.sessionsRemaining > 0);
    if (sub) {
      setCrmDiscount(deductMembershipSession({ sessionsRemaining: sub.sessionsRemaining, packageName: sub.packageName }, totals.subtotal));
      return;
    }
    // Check happy hour
    const now = new Date();
    const activePromo = DEMO_HAPPY_HOUR_PROMOS.find((p) => isHappyHourActive(p, now));
    if (activePromo) {
      const discountAmt = Math.round(totals.subtotal * activePromo.discountPercent / 100);
      setCrmDiscount({ type: "HAPPY_HOUR", description: `${activePromo.name} — ${activePromo.discountPercent}%`, discountPercent: activePromo.discountPercent, discountAmount: discountAmt, newQuotaRemaining: null });
    } else {
      setCrmDiscount(null);
    }
  }, [customerPhone, totals.subtotal]);

  const qrisPayload = useMemo(
    () => buildDynamicQrisPayload({ amount: totals.total, reference }),
    [reference, totals.total],
  );

  useEffect(() => {
    if (!open) return;

    setCashReceived("");
    setEdcReference("");
    setSplits([
      { method: "CASH", amount: 0 },
      { method: "QRIS", amount: 0 },
    ]);
    setError(null);
    setMethod("CASH");
  }, [open]);

  const cashValue = formatRupiahInput(cashReceived);
  const change = computeChange(cashValue, totals.total);
  const splitDifference = sumSplits(splits) - totals.total;

  function buildPayments(): PaymentSplit[] | null {
    if (method === "CASH") {
      if (cashValue < totals.total) {
        setError("Uang tunai yang diterima kurang dari total tagihan.");
        return null;
      }

      return [{ method: "CASH", amount: cashValue }];
    }

    if (method === "QRIS") {
      return [{ method: "QRIS", amount: totals.total }];
    }

    if (method === "EDC") {
      return [
        {
          method: "EDC",
          amount: totals.total,
          referenceNo: edcReference.trim() || undefined,
        },
      ];
    }

    const active = splits.filter((split) => split.amount > 0);
    const validation = validateSplits(active, totals.total);

    if (active.length < 2) {
      setError("Split payment membutuhkan minimal dua metode pembayaran.");
      return null;
    }

    if (!validation.isBalanced) {
      setError(validation.message ?? "Nominal split tidak seimbang.");
      return null;
    }

    return active;
  }

  function handleConfirm() {
    setError(null);

    const payments = buildPayments();

    if (!payments) return;

    onConfirm({ payments, customerName, customerPhone });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Pembayaran</DialogTitle>
          <DialogDescription>
            Total tagihan{" "}
            <span className="font-semibold text-slate-900 dark:text-white">
              {formatRupiah(totals.total)}
            </span>{" "}
            {totals.taxAmount > 0
              ? `(termasuk PB1 ${formatRupiah(totals.taxAmount)})`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {METHODS.map((item) => {
            const Icon = item.icon;
            const active = method === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMethod(item.id);
                  setError(null);
                }}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-medium transition-all duration-200",
                  active
                    ? "border-cyan-400/60 bg-cyan-400/20 text-slate-900 dark:text-white"
                    : "border-white/20 bg-white/10 text-slate-700 hover:bg-white/25 dark:border-white/10 dark:text-slate-200",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {method === "CASH" ? (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="cash-received">Uang Diterima (Rp)</Label>
              <Input
                id="cash-received"
                inputMode="numeric"
                value={cashReceived}
                onChange={(event) => setCashReceived(event.target.value)}
                placeholder={totals.total.toString()}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCashReceived(totals.total.toString())}
                className="glass-button px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
              >
                Uang Pas
              </button>
              {QUICK_AMOUNTS.filter((amount) => amount >= totals.total).map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setCashReceived(amount.toString())}
                  className="glass-button px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {formatRupiah(amount)}
                </button>
              ))}
            </div>

            <div className="glass-card flex items-center justify-between p-3">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Kembalian
              </span>
              <span className="text-lg font-semibold text-slate-900 dark:text-white">
                {formatRupiah(change)}
              </span>
            </div>
          </div>
        ) : null}

        {method === "QRIS" ? (
          <div className="space-y-3">
            <div className="glass-card flex flex-col items-center gap-3 p-4 sm:flex-row sm:items-start">
              <div className="rounded-2xl bg-white p-3">
                <QRCodeSVG
                  value={qrisPayload}
                  size={168}
                  level="M"
                  fgColor="#0f172a"
                  bgColor="#ffffff"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                <Badge variant="cyan">
                  <QrCode className="h-3 w-3" />
                  QRIS Dinamis
                </Badge>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatRupiah(totals.total)}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {describeQrisMerchant(QRIS_MERCHANT)}
                </p>
                <p className="break-all font-mono text-[10px] leading-relaxed text-slate-500 dark:text-slate-500">
                  {qrisPayload}
                </p>
                {!isQrisConfigured() ? (
                  <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-700 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    NMID merchant belum diisi (NEXT_PUBLIC_QRIS_MERCHANT_ID),
                    jadi QR ini masih pratinjau struktural dan belum bisa
                    discan aplikasi bank.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {method === "EDC" ? (
          <div className="space-y-2">
            <Label htmlFor="edc-reference">No. Referensi EDC (opsional)</Label>
            <Input
              id="edc-reference"
              value={edcReference}
              onChange={(event) => setEdcReference(event.target.value)}
              placeholder="mis. 482913"
            />
          </div>
        ) : null}

        {method === "SPLIT" ? (
          <div className="space-y-3">
            {splits.map((split, index) => (
              <div key={index} className="flex items-end gap-2">
                <div className="w-32 space-y-2">
                  <Label>Metode</Label>
                  <Select
                    value={split.method}
                    onChange={(event) =>
                      setSplits((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, method: event.target.value as TenderMethod }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="CASH">Tunai</option>
                    <option value="QRIS">QRIS</option>
                    <option value="EDC">EDC</option>
                  </Select>
                </div>
                <div className="flex-1 space-y-2">
                  <Label>Nominal (Rp)</Label>
                  <Input
                    inputMode="numeric"
                    value={split.amount === 0 ? "" : split.amount.toString()}
                    onChange={(event) =>
                      setSplits((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, amount: formatRupiahInput(event.target.value) }
                            : item,
                        ),
                      )
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Hapus baris pembayaran"
                  disabled={splits.length <= 2}
                  onClick={() =>
                    setSplits((current) => current.filter((_, i) => i !== index))
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <Button
              type="button"
              variant="glass"
              size="sm"
              className="text-slate-900 dark:text-white"
              onClick={() => setSplits((current) => [...current, { method: "CASH", amount: 0 }])}
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Metode
            </Button>

            <div
              className={cn(
                "glass-card flex items-center justify-between p-3 text-sm",
                splitDifference !== 0 && "border-amber-400/40",
              )}
            >
              <span className="text-slate-600 dark:text-slate-400">
                Total pembayaran
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatRupiah(sumSplits(splits))} / {formatRupiah(totals.total)}
              </span>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4">
          <div className="space-y-2">
            <Label htmlFor="customer-name">Nama Pelanggan (opsional)</Label>
            <Input
              id="customer-name"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Untuk e-receipt"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="customer-phone">No. WhatsApp (e-receipt)</Label>
            <Input
              id="customer-phone"
              inputMode="tel"
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              placeholder="0812xxxxxxx"
            />
          </div>
        </div>

        {crmDiscount && crmDiscount.type !== "NONE" && (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm">
            <Badge variant="success" className="text-[10px]">{crmDiscount.type === "MEMBERSHIP" ? "MEMBER" : "PROMO"}</Badge>
            <div className="flex-1">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{crmDiscount.description}</span>
              <span className="block text-[10px] text-emerald-600/70">Diskon: {formatRupiah(crmDiscount.discountAmount)}</span>
            </div>
          </div>
        )}

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-400/15 p-3 text-sm text-red-700 dark:text-red-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="button" size="lg" onClick={handleConfirm}>
            Selesaikan Pembayaran
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
