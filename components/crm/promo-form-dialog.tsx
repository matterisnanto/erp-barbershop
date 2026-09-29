"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import type { DayOfWeek, HappyHourPromo } from "@/lib/crm/types";

interface PromoFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editPromo?: HappyHourPromo | null;
  onSaved?: () => void;
}

interface PromoForm {
  name: string; description: string; discountPercent: number;
  startTime: string; endTime: string; days: DayOfWeek[];
  applicableServices: string[]; isActive: boolean; branchId: string | null;
}

const ALL_DAYS: DayOfWeek[] = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const DAY_LABELS: Record<DayOfWeek, string> = { MON: "Sen", TUE: "Sel", WED: "Rab", THU: "Kam", FRI: "Jum", SAT: "Sab", SUN: "Min" };

const EMPTY_FORM: PromoForm = {
  name: "", description: "", discountPercent: 10,
  startTime: "14:00", endTime: "17:00", days: [],
  applicableServices: [], isActive: true, branchId: null,
};

export function PromoFormDialog({ open, onOpenChange, editPromo, onSaved }: PromoFormDialogProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";

  const [form, setForm] = useState<PromoForm>(() => editPromo ? {
    name: editPromo.name, description: editPromo.description, discountPercent: editPromo.discountPercent,
    startTime: editPromo.startTime, endTime: editPromo.endTime, days: [...editPromo.days],
    applicableServices: [...editPromo.applicableServices], isActive: editPromo.isActive, branchId: editPromo.branchId,
  } : { ...EMPTY_FORM });

  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const set = useCallback((field: string, value: unknown) => setForm((p) => ({ ...p, [field]: value })), []);
  const toggleDay = useCallback((day: DayOfWeek) => setForm((p) => ({
    ...p, days: p.days.includes(day) ? p.days.filter((d) => d !== day) : [...p.days, day],
  })), []);

  function resetForm() { setForm({ ...EMPTY_FORM }); }

  const handleSave = useCallback(() => {
    const actionId = editPromo ? "crm_edit" : "crm_add";
    if (!(isSuperAdmin || hasActionPermission(user.role, actionId, actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (!form.name.trim()) { toast("Nama promo wajib diisi.", "error"); return; }
    if (form.discountPercent <= 0 || form.discountPercent > 100) { toast("Diskon harus 1-100%.", "error"); return; }
    if (!form.startTime || !form.endTime) { toast("Jam aktif wajib diisi.", "error"); return; }
    const doSave = () => {
      setSaving(true);
      setTimeout(() => {
        toast(`${editPromo ? "Edit" : "Tambah"} promo berhasil.`, "success");
        setSaving(false); resetForm(); onOpenChange(false); onSaved?.();
      }, 400);
    };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [form, editPromo, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);

  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="w-[92vw] max-w-lg rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editPromo ? "Edit Promo" : "+ Tambah Promo Baru"}</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2"><Label>Nama Promo *</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Senin Hemat" /></div>
          <div className="space-y-2"><Label>Deskripsi</Label><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Diskon spesial..." className="min-h-[48px]" /></div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-2"><Label>Diskon (%) *</Label><Input type="number" min={1} max={100} value={form.discountPercent} onChange={(e) => set("discountPercent", Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Jam Mulai *</Label><Input type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} /></div>
            <div className="space-y-2"><Label>Jam Selesai *</Label><Input type="time" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} /></div>
          </div>
          <div className="space-y-2">
            <Label>Hari Aktif</Label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DAYS.map((d) => (
                <button key={d} type="button" onClick={() => toggleDay(d)}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all ${form.days.includes(d) ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30" : "bg-white/5 text-slate-500 border border-white/10 hover:bg-white/10"}`}>
                  {DAY_LABELS[d]}
                </button>
              ))}
              {form.days.length === 0 && <span className="text-[11px] text-slate-400">Semua hari</span>}
            </div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving}>{saving ? "Menyimpan..." : editPromo ? "Simpan Perubahan" : "Tambah Promo"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId={editPromo ? "crm_edit" : "crm_add"} actionLabel={editPromo ? "Edit Promo" : "Tambah Promo"} onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}
