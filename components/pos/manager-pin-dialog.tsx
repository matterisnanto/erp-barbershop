"use client";

import { useEffect, useState, useTransition } from "react";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";

import { authorizeManagerPinAction } from "@/app/(dashboard)/pos/actions";
import { PinKeypad } from "@/components/pos/pin-keypad";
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
import type { ManagerAuthorization } from "@/lib/pos/types";

interface ManagerPinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** Audit action label, e.g. DISCOUNT_OVERRIDE. */
  action: string;
  branchId: string;
  context?: Record<string, unknown>;
  onAuthorized: (authorization: ManagerAuthorization) => void;
}

/**
 * Fraud-control gate for manual discounts above the limit. The PIN is verified
 * server-side and the authorisation is written to `audit_logs` before the
 * caller is allowed to continue.
 */
export function ManagerPinDialog({
  open,
  onOpenChange,
  title,
  description,
  action,
  branchId,
  context,
  onAuthorized,
}: ManagerPinDialogProps) {
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) return;

    const timer = window.setTimeout(() => {
      setPin("");
      setError(null);
    }, 200);

    return () => window.clearTimeout(timer);
  }, [open]);

  function submit(candidate: string) {
    setError(null);

    startTransition(async () => {
      const result = await authorizeManagerPinAction({
        identifier,
        pin: candidate,
        action,
        branchId,
        context,
      });

      if (!result.ok) {
        setError(result.message);
        setPin("");
        return;
      }

      setPin("");
      onAuthorized(result.authorization);
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="grid h-11 w-11 place-items-center rounded-xl border border-amber-400/30 bg-amber-400/15">
            <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-300" />
          </span>
          <DialogTitle className="text-lg">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="manager-identifier">
              Email / No. HP / Kode Karyawan Manager
            </Label>
            <Input
              id="manager-identifier"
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
            disabled={isPending || pin.length !== 6 || identifier.length === 0}
            onClick={() => submit(pin)}
          >
            {isPending ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
            Otorisasi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
