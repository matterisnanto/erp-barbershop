"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { formatRupiah } from "@/lib/utils";
import { DEMO_CUSTOMERS, DEMO_MEMBERSHIP_PACKAGES } from "@/lib/crm/demo";

interface MembershipPurchaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}

export function MembershipPurchaseDialog({ open, onOpenChange, onSaved }: MembershipPurchaseDialogProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [customerId, setCustomerId] = useState("");
  const [packageId, setPackageId] = useState("");
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const activeCustomers = DEMO_CUSTOMERS.filter((c) => c.isActive);
  const activePackages = DEMO_MEMBERSHIP_PACKAGES.filter((p) => p.isActive);
  const selectedPkg = activePackages.find((p) => p.id === packageId);

  function resetForm() { setCustomerId(""); setPackageId(""); }
  const handleSave = useCallback(() => {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_add", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (!customerId) { toast("Pilih pelanggan.", "error"); return; }
    if (!packageId) { toast("Pilih paket membership.", "error"); return; }
    const doSave = () => { setSaving(true); setTimeout(() => {
      toast("Pembelian membership berhasil.", "success"); setSaving(false); resetForm(); onOpenChange(false); onSaved?.();
    }, 400); };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [customerId, packageId, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);
  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Pendaftaran / Pembelian Membership</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2"><Label>Pelanggan *</Label>
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}><option value="">Pilih Pelanggan...</option>
              {activeCustomers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
            </Select></div>
          <div className="space-y-2"><Label>Paket Membership *</Label>
            <Select value={packageId} onChange={(e) => setPackageId(e.target.value)}><option value="">Pilih Paket...</option>
              {activePackages.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatRupiah(p.price)}</option>)}
            </Select></div>
          {selectedPkg && (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-[11px] space-y-1">
              <div className="text-slate-700 dark:text-slate-300">{selectedPkg.description}</div>
              <div className="text-slate-500">Sesi: {selectedPkg.includedSessions >= 999 ? "Tak terbatas" : selectedPkg.includedSessions} · Diskon Retail: {selectedPkg.retailDiscountPercent}% · Bonus Poin: {selectedPkg.bonusPoints}</div>
            </div>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving || !customerId || !packageId}>{saving ? "Memproses..." : "Beli Membership"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="crm_add" actionLabel="Pembelian Membership" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}
