"use client";

import { useCallback, useState } from "react";
import { Settings, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";

interface PayrollPeriodConfigProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}

export function PayrollPeriodConfig({ open, onOpenChange, onSaved }: PayrollPeriodConfigProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";

  const [period, setPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [paymentDay, setPaymentDay] = useState("5");
  const [autoCalculate, setAutoCalculate] = useState(true);
  const [cutOffDay, setCutOffDay] = useState("25");
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  function resetForm() { setPaymentDay("5"); setAutoCalculate(true); setCutOffDay("25"); }

  const handleSave = useCallback(() => {
    if (!(isSuperAdmin || hasActionPermission(user.role, "hrm_edit", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (!period) { toast("Periode wajib diisi.", "error"); return; }
    const doSave = () => {
      setSaving(true);
      setTimeout(() => {
        toast(`Konfigurasi payroll ${period} berhasil disimpan.`, "success");
        setSaving(false); resetForm(); onOpenChange(false); onSaved?.();
      }, 400);
    };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [period, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);

  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Settings className="h-5 w-5 text-cyan-500" /> Konfigurasi Periode Payroll</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Periode (Bulan) *</Label>
            <Input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Tanggal Potong</Label><Select value={cutOffDay} onChange={(e) => setCutOffDay(e.target.value)}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
            </Select></div>
            <div className="space-y-2"><Label>Tanggal Bayar</Label><Select value={paymentDay} onChange={(e) => setPaymentDay(e.target.value)}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
            </Select></div>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="auto-calc" checked={autoCalculate} onChange={(e) => setAutoCalculate(e.target.checked)} className="rounded border-white/20" />
            <Label htmlFor="auto-calc" className="text-xs">Auto-kalkulasi komisi & bonus dari data transaksi POS</Label>
          </div>
          <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/20 p-3 text-[11px] text-cyan-700 dark:text-cyan-300">
            <p className="font-semibold">Info:</p>
            <p>Potong tanggal {cutOffDay}, bayar tanggal {paymentDay} setiap bulan. {autoCalculate ? "Komisi otomatis dari data POS." : "Komisi diinput manual."}</p>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            <Save className="h-3.5 w-3.5 mr-1" /> {saving ? "Menyimpan..." : "Simpan Konfigurasi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="hrm_edit" actionLabel="Konfigurasi Payroll" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}
