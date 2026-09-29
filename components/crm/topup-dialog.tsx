"use client";

import { useCallback, useState } from "react";
import { Wallet, Banknote, Smartphone, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { formatRupiah } from "@/lib/utils";
import type { Customer } from "@/lib/crm/types";

interface TopUpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  onSaved?: () => void;
}

const QUICK_AMOUNTS = [50_000, 100_000, 250_000, 500_000];

export function TopUpDialog({ open, onOpenChange, customer, onSaved }: TopUpDialogProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState("CASH");
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  function resetForm() { setAmount(0); setMethod("CASH"); }

  const handleSave = useCallback(() => {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_edit", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (!customer) return;
    if (amount <= 0) { toast("Nominal top-up harus lebih dari Rp 0.", "error"); return; }
    const doSave = () => {
      setSaving(true);
      setTimeout(() => {
        toast(`Top-up ${formatRupiah(amount)} untuk ${customer.name} berhasil.`, "success");
        setSaving(false); resetForm(); onOpenChange(false); onSaved?.();
      }, 400);
    };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [amount, customer, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);

  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-cyan-500" />
            Top-Up Saldo Deposit
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {customer && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{customer.name}</div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[11px] text-slate-500">Saldo Saat Ini</span>
                <span className="text-sm font-bold text-cyan-500">{formatRupiah(customer.depositBalance)}</span>
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label>Nominal Top-Up *</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">Rp</span>
              <Input type="number" min={1000} step={5000} value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} placeholder="Masukkan nominal..." className="pl-10" />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-[11px] text-slate-500 uppercase tracking-wide">Quick Amount</Label>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_AMOUNTS.map((qa) => (
                <button key={qa} type="button" onClick={() => setAmount(qa)} className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${amount === qa ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300" : "border-white/10 bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/10"}`}>
                  {formatRupiah(qa)}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Metode Pembayaran</Label>
            <div className="grid grid-cols-3 gap-2">
              {[{ id: "CASH", label: "Tunai", icon: Banknote }, { id: "QRIS", label: "QRIS", icon: Smartphone }, { id: "TRANSFER", label: "Transfer", icon: CreditCard }].map((m) => (
                <button key={m.id} type="button" onClick={() => setMethod(m.id)} className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] font-semibold transition-all ${method === m.id ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300" : "border-white/10 bg-white/5 text-slate-500 hover:bg-white/10"}`}>
                  <m.icon className="h-4 w-4" />
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving || amount <= 0}>{saving ? "Memproses..." : `Top-Up ${amount > 0 ? formatRupiah(amount) : ""}`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="crm_edit" actionLabel="Top-Up Saldo Deposit" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}
