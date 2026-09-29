"use client";

import { useCallback, useState } from "react";
import { Gift, Sparkles, Scissors, Crown, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";
import type { Customer, RedemptionCatalogItem } from "@/lib/crm/types";
import { DEMO_REDEMPTION_CATALOG } from "@/lib/crm/demo";

interface RedeemPointsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  onSaved?: () => void;
}

const ICONS: Record<string, typeof Tag> = { tag: Tag, sparkles: Sparkles, scissors: Scissors, crown: Crown, gift: Gift };

export function RedeemPointsDialog({ open, onOpenChange, customer, onSaved }: RedeemPointsDialogProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [selectedItem, setSelectedItem] = useState<RedemptionCatalogItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const activeCatalog = DEMO_REDEMPTION_CATALOG.filter((i) => i.isActive);
  const canAfford = (item: RedemptionCatalogItem) => (customer?.loyaltyPoints ?? 0) >= item.pointsCost;

  function resetForm() { setSelectedItem(null); }

  const handleSave = useCallback(() => {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_edit", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (!customer || !selectedItem) return;
    if (!canAfford(selectedItem)) { toast("Poin tidak mencukupi.", "error"); return; }
    const doSave = () => {
      setSaving(true);
      setTimeout(() => {
        toast(`Penukaran "${selectedItem.name}" untuk ${customer.name} berhasil.`, "success");
        setSaving(false); resetForm(); onOpenChange(false); onSaved?.();
      }, 400);
    };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [customer, selectedItem, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);

  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="w-[92vw] max-w-lg rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-amber-500" />
            Tukar Poin Loyalitas
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {customer && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{customer.name}</div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[11px] text-slate-500">Poin Tersedia</span>
                <span className="text-sm font-bold text-amber-500">{customer.loyaltyPoints.toLocaleString("id-ID")} Pts</span>
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label className="text-[11px] text-slate-500 uppercase tracking-wide">Katalog Penukaran</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeCatalog.map((item) => {
                const Icon = ICONS[item.icon] ?? Tag;
                const affordable = canAfford(item);
                const selected = selectedItem?.id === item.id;
                return (
                  <button key={item.id} type="button" onClick={() => affordable && setSelectedItem(item)} disabled={!affordable} className={cn("flex items-start gap-3 rounded-xl border p-3 text-left transition-all", selected ? "border-amber-400/50 bg-amber-500/10" : affordable ? "border-white/10 bg-white/5 hover:bg-white/10" : "border-white/5 bg-white/[0.02] opacity-50 cursor-not-allowed")}>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{item.description}</div>
                      <div className="mt-1 text-[10px] font-bold text-amber-500">{item.pointsCost.toLocaleString("id-ID")} Pts</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving || !selectedItem}>{saving ? "Memproses..." : "Tukar Poin"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="crm_edit" actionLabel="Tukar Poin Loyalitas" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}