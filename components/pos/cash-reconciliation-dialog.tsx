"use client";

import { useEffect, useState, useTransition } from "react";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Coins,
  Loader2,
  Scale,
  Wallet,
} from "lucide-react";

import { fetchExpectedCashAction, submitCashReconciliationAction } from "@/app/(dashboard)/pos/actions";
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
import { Textarea } from "@/components/ui/textarea";
import { computeReconciliation, formatRupiahInput } from "@/lib/pos/pricing";
import { cn, formatRupiah } from "@/lib/utils";

interface CashReconciliationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branchId: string;
  branchName: string;
  shiftDate: string;
  /** Cash collected locally today (used when the database has no number). */
  localExpectedSalesCash: number;
  onSubmitted: (message: string) => void;
}

/**
 * Cash Drawer Handover: opening float + physical count, with the variance
 * computed automatically. The expected figure is re-derived server-side from
 * `daily_cash_expected()` when Supabase is reachable.
 */
export function CashReconciliationDialog({
  open,
  onOpenChange,
  branchId,
  branchName,
  shiftDate,
  localExpectedSalesCash,
  onSubmitted,
}: CashReconciliationDialogProps) {
  const [openingAmount, setOpeningAmount] = useState("");
  const [physicalAmount, setPhysicalAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [serverExpected, setServerExpected] = useState<number | null>(null);
  const [expectedSource, setExpectedSource] = useState<"supabase" | "local">("local");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;

    setError(null);
    setSuccess(null);
    setServerExpected(null);

    let cancelled = false;

    void fetchExpectedCashAction({ branchId, shiftDate }).then((result) => {
      if (cancelled) return;

      if (result.expectedSalesCash !== null) {
        setServerExpected(result.expectedSalesCash);
        setExpectedSource(result.source);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [branchId, open, shiftDate]);

  const opening = formatRupiahInput(openingAmount);
  const physical = formatRupiahInput(physicalAmount);
  const expectedSalesCash = serverExpected ?? localExpectedSalesCash;

  const reconciliation = computeReconciliation({
    openingAmount: opening,
    expectedSalesCash,
    actualPhysicalAmount: physical,
  });

  function handleSubmit() {
    setError(null);
    setSuccess(null);

    startTransition(async () => {
      const result = await submitCashReconciliationAction({
        branchId,
        openingAmount: opening,
        actualPhysicalAmount: physical,
        notes,
        shiftDate,
        localExpectedSalesCash,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setSuccess(result.message);
      onSubmitted(result.message);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/25 bg-white/15">
            <Scale className="h-5 w-5 text-cyan-600 dark:text-cyan-300" />
          </span>
          <DialogTitle className="text-lg">
            Rekonsiliasi Kas & Handover Shift
          </DialogTitle>
          <DialogDescription>
            {branchName} · {shiftDate}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4">
          <div className="space-y-2">
            <Label htmlFor="opening-amount" className="flex items-center gap-1.5">
              <Wallet className="h-3 w-3" />
              Kas Awal Shift (Rp)
            </Label>
            <Input
              id="opening-amount"
              inputMode="numeric"
              value={openingAmount}
              onChange={(event) => setOpeningAmount(event.target.value)}
              placeholder="200000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="physical-amount" className="flex items-center gap-1.5">
              <Banknote className="h-3 w-3" />
              Kas Fisik Akhir (Rp)
            </Label>
            <Input
              id="physical-amount"
              inputMode="numeric"
              value={physicalAmount}
              onChange={(event) => setPhysicalAmount(event.target.value)}
              placeholder="0"
            />
          </div>
        </div>

        <div className="glass-card space-y-2 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              Penjualan tunai hari ini
              <Badge variant={expectedSource === "supabase" ? "success" : "glass"}>
                {expectedSource === "supabase" ? "database" : "lokal"}
              </Badge>
            </span>
            <span className="font-medium text-slate-900 dark:text-white">
              {formatRupiah(expectedSalesCash)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600 dark:text-slate-400">
              Kas seharusnya di drawer
            </span>
            <span className="font-medium text-slate-900 dark:text-white">
              {formatRupiah(reconciliation.expectedDrawer)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-white/20 pt-2 dark:border-white/10">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <Coins className="h-3.5 w-3.5" />
              Selisih kas
            </span>
            <span
              className={cn(
                "font-semibold",
                reconciliation.status === "BALANCED" &&
                  "text-slate-900 dark:text-white",
                reconciliation.status === "SURPLUS" &&
                  "text-emerald-600 dark:text-emerald-300",
                reconciliation.status === "SHORTAGE" &&
                  "text-red-600 dark:text-red-300",
              )}
            >
              {reconciliation.discrepancyAmount > 0 ? "+" : ""}
              {formatRupiah(reconciliation.discrepancyAmount)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-500">
            {reconciliation.status === "BALANCED"
              ? "Kas seimbang — tidak ada selisih."
              : reconciliation.status === "SURPLUS"
                ? "Ada kelebihan kas. Periksa kemungkinan kembalian yang tidak diberikan."
                : "Ada kekurangan kas. Wajib dicatat dan dilaporkan ke Branch Manager."}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="reconciliation-notes">Catatan (opsional)</Label>
          <Textarea
            id="reconciliation-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="mis. selisih karena pembulatan kembalian"
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-400/15 p-3 text-sm text-red-700 dark:text-red-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        ) : null}

        {success ? (
          <p className="flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/15 p-3 text-sm text-emerald-700 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            {success}
          </p>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : <Scale />}
            Simpan Handover
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
