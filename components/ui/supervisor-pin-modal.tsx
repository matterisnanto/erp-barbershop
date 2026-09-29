"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";
import { usePinPolicy } from "@/lib/pin-policy/hooks";
import { PIN_ROLE_LEVEL_LABELS } from "@/lib/pin-policy/types";
import type { PinRoleLevel } from "@/lib/pin-policy/types";
import { useWorkspace } from "@/components/providers/workspace-provider";

const DEMO_PINS: Record<string, string> = {
  "123456": "SUPER_ADMIN",
  "654321": "BRANCH_MANAGER",
  "112233": "BRANCH_MANAGER",
  "334455": "AREA_MANAGER",
};

const ROLE_HIERARCHY: Record<string, number> = {
  SUPER_ADMIN: 5, AREA_MANAGER: 4, BRANCH_MANAGER: 3, CASHIER: 2, BARBER: 1,
};
const LEVEL_HIERARCHY: Record<string, number> = {
  SUPER_ADMIN: 5, AREA_MANAGER: 4, BRANCH_MANAGER: 3,
};
function roleMeetsMinimum(userRole: string, minLevel: PinRoleLevel): boolean {
  return (ROLE_HIERARCHY[userRole] ?? 0) >= (LEVEL_HIERARCHY[minLevel] ?? 99);
}

interface SupervisorPinModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actionId: string;
  actionLabel: string;
  onAuthorized: () => void;
  overrideMinRole?: PinRoleLevel;
}

export function SupervisorPinModal({
  open, onOpenChange, actionId, actionLabel, onAuthorized, overrideMinRole,
}: SupervisorPinModalProps) {
  const { toast } = useToast();
  const { isPinRequired, getMinRole, recordAudit } = usePinPolicy();
  const { user } = useWorkspace();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pinRequired = isPinRequired(actionId);
  const minRole = overrideMinRole ?? getMinRole(actionId);
  const minRoleLabel = PIN_ROLE_LEVEL_LABELS[minRole];

  useEffect(() => {
    if (open && !pinRequired) {
      const t = window.setTimeout(() => {
        recordAudit({
          actionId, actionLabel,
          performedBy: user.name, performedByRole: user.role,
          authorizedBy: "Otomatis (Kebijakan PIN Nonaktif)", authorizedByRole: user.role,
          payloadChanges: "",
        });
        onOpenChange(false); onAuthorized();
      }, 50);
      return () => window.clearTimeout(t);
    }
  }, [open, pinRequired, actionId, actionLabel, onAuthorized, onOpenChange, recordAudit, user.name, user.role]);
  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 150);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      const t = window.setTimeout(() => { setPin(""); setError(null); }, 200);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const validatePin = useCallback((candidate: string) => {
    const role = DEMO_PINS[candidate];
    if (!role) {
      setError("PIN tidak valid. Hanya PIN Supervisor yang diterima.");
      toast("PIN supervisor salah \u2014 aksi dibatalkan.", "error");
      setPin("");
      return;
    }
    if (role === "CASHIER" || role === "BARBER") {
      setError("PIN harus milik Branch Manager / Area Manager / Super Admin.");
      toast("PIN supervisor salah.", "error");
      setPin("");
      return;
    }
    if (!roleMeetsMinimum(role, minRole)) {
      setError(`PIN ini adalah ${role}. Diperlukan minimal: ${minRoleLabel}.`);
      toast(`Role PIN tidak mencukupi. Minimal: ${minRoleLabel}.`, "error");
      setPin("");
      return;
    }
    setIsPending(true);
    window.setTimeout(() => {
      setIsPending(false); setPin(""); setError(null);
      onOpenChange(false);
      recordAudit({
        actionId, actionLabel,
        performedBy: user.name, performedByRole: user.role,
        authorizedBy: `${role} (PIN)`, authorizedByRole: role as PinRoleLevel,
        payloadChanges: "",
      });
      onAuthorized();
      toast(actionLabel + " berhasil diotorisasi.", "success");
    }, 400);
  }, [actionId, actionLabel, minRole, minRoleLabel, onAuthorized, onOpenChange, recordAudit, toast, user.name, user.role]);

  function handleDigit(d: string) {
    setError(null);
    const n = (pin + d).slice(0, 6);
    setPin(n);
    if (n.length === 6) window.setTimeout(() => validatePin(n), 150);
  }
  function handleBackspace() { setError(null); setPin(p => p.slice(0, -1)); }
  function handleSubmit(e: React.FormEvent) { e.preventDefault(); if (pin.length === 6) validatePin(pin); }

  if (!pinRequired) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <span className="grid h-11 w-11 place-items-center rounded-xl border border-amber-400/30 bg-amber-400/15">
            <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-300" />
          </span>
          <DialogTitle className="text-lg">Otorisasi Supervisor</DialogTitle>
          <DialogDescription>
            Masukkan PIN 6-digit <strong>{minRoleLabel}</strong> untuk menyetujui:{" "}
            <span className="font-medium text-slate-900 dark:text-white">{actionLabel}</span>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>PIN Supervisor 6 Digit</Label>
            <div className="flex items-center justify-center gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className={cn(
                  "h-11 w-9 rounded-xl border-2 text-center text-lg font-bold transition-all",
                  error ? "border-red-400/50 bg-red-400/10"
                    : pin.length > i ? "border-cyan-400/50 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"
                    : "border-white/15 bg-white/5 dark:border-white/10 dark:bg-black/20",
                )}>
                  {pin.length > i ? "\u25cf" : ""}
                </div>
              ))}
            </div>
            <input ref={inputRef} type="password" inputMode="numeric" maxLength={6}
              pattern="[0-9]{6}" value={pin} onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setPin(v); setError(null);
                if (v.length === 6) window.setTimeout(() => validatePin(v), 150);
              }}
              className="sr-only" autoComplete="off" aria-label="PIN Supervisor" />
            <div className="grid grid-cols-3 gap-2 pt-1">
              {["1","2","3","4","5","6","7","8","9","","0","⌫"].map((d, i) => {
                if (d === "") return <div key={i} />;
                if (d === "⌫") {
                  return (
                    <button key={i} type="button" onClick={handleBackspace}
                      disabled={isPending || pin.length === 0}
                      className="grid h-11 place-items-center rounded-xl border border-white/15 bg-white/5 text-sm font-medium transition-colors hover:bg-white/15 disabled:opacity-40 dark:bg-black/20 dark:hover:bg-white/10">
                      ⌫
                    </button>
                  );
                }
                return (
                  <button key={i} type="button" onClick={() => handleDigit(d)}
                    disabled={isPending || pin.length >= 6}
                    className="grid h-11 place-items-center rounded-xl border border-white/15 bg-white/5 text-lg font-semibold transition-colors hover:bg-white/15 disabled:opacity-40 dark:bg-black/20 dark:hover:bg-white/10">
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
          {error ? (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-400/15 p-3 text-sm text-red-700 dark:text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Batal</Button>
          <Button type="button" disabled={isPending || pin.length !== 6} onClick={() => validatePin(pin)}>
            {isPending ? <Loader2 className="animate-spin h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            {isPending ? "Memproses\u2026" : "Otorisasi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
