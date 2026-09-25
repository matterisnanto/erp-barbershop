"use client";

import { useEffect, useState, useTransition } from "react";
import { AlertCircle, Loader2, RotateCcw, Undo2 } from "lucide-react";

import { applyTransactionActionAction } from "@/app/(dashboard)/pos/actions";
import { PinKeypad } from "@/components/pos/pin-keypad";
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
import type { LocalTransaction } from "@/lib/pos/types";
import { formatRupiah } from "@/lib/utils";

interface VoidRefundDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: LocalTransaction | null;
  action: "VOID" | "REFUND";
  branchId: string;
  onApplied: (result: {
    status: "VOID" | "REFUNDED";
    managerId: string;
    managerName: string;
    message: string;
    synced: boolean;
    reason: string;
  }) => void;
}

/**
 * Void / Refund with mandatory manager PIN.
 *
 * Unlike the discount override, this dialog performs the mutation itself: the
 * server action verifies the PIN and writes the new status plus the audit row
 * in one call, so the authorisation cannot be separated from the action.
 */
export function VoidRefundDialog({
  open,
  onOpenChange,
  transaction,
  action,
  branchId,
  onApplied,
}: VoidRefundDialogProps) {
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;

    setPin("");
    setReason("");
    setError(null);
  }, [open, transaction?.offlineGuid]);

  if (!transaction) return null;

  const isVoid = action === "VOID";
  const reference =
    transaction.invoiceNumber ??
    `REF-LOKAL-${transaction.offlineGuid.slice(0, 8).toUpperCase()}`;

  function submit(candidate: string) {
    setError(null);

    startTransition(async () => {
      const result = await applyTransactionActionAction({
        offlineGuid: transaction!.offlineGuid,
        serverId: transaction!.serverId,
        action,
        reason,
        identifier,
        pin: candidate,
        branchId,
      });

      if (!result.ok) {
        setError(result.message);
        setPin("");
        return;
      }

      setPin("");
      onApplied({
        status: isVoid ? "VOID" : "REFUNDED",
        managerId: result.authorization.managerId,
        managerName: result.authorization.managerName,
        message: result.message,
        synced: result.synced,
        reason: reason.trim(),
      });
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="grid h-11 w-11 place-items-center rounded-xl border border-red-400/30 bg-red-400/15">
            {isVoid ? (
              <Undo2 className="h-5 w-5 text-red-600 dark:text-red-300" />
            ) : (
              <RotateCcw className="h-5 w-5 text-red-600 dark:text-red-300" />
            )}
          </span>
          <DialogTitle className="text-lg">
            {isVoid ? "Void Transaksi" : "Refund Transaksi"}
          </DialogTitle>
          <DialogDescription>
            {reference} · {transaction.items.length} item ·{" "}
            {formatRupiah(transaction.finalAmount)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="glass">{transaction.paymentMethod}</Badge>
            {transaction.synced === 1 ? (
              <Badge variant="success">Tersinkron</Badge>
            ) : (
              <Badge variant="warning">Masih lokal</Badge>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="void-reason">
              Alasan {isVoid ? "Void" : "Refund"} (wajib)
            </Label>
            <Textarea
              id="void-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="mis. pelanggan membatalkan, salah input layanan"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="void-manager">Kode Karyawan / Email Manager</Label>
            <Input
              id="void-manager"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="mis. AW-001"
              autoComplete="off"
            />
          </div>

          <PinKeypad
            value={pin}
            onChange={(next) => {
              setPin(next);
              setError(null);
            }}
            onSubmit={submit}
            disabled={isPending}
            accent="amber"
            label="PIN Manager 6 Digit"
          />

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-400/15 p-3 text-sm text-red-700 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending || pin.length !== 6 || reason.trim().length < 4}
            onClick={() => submit(pin)}
          >
            {isPending ? <Loader2 className="animate-spin" /> : null}
            Konfirmasi {isVoid ? "Void" : "Refund"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
