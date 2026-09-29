"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import type { Customer, Gender } from "@/lib/crm/types";

interface CustomerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editCustomer?: Customer | null;
  onSaved?: () => void;
}

interface CustomerForm {
  name: string; phone: string; email: string; gender: Gender;
  dateOfBirth: string; notes: string;
}

const EMPTY_FORM: CustomerForm = { name: "", phone: "", email: "", gender: "MALE", dateOfBirth: "", notes: "" };

export function CustomerFormDialog({ open, onOpenChange, editCustomer, onSaved }: CustomerFormDialogProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [form, setForm] = useState<CustomerForm>(() => editCustomer ? {
    name: editCustomer.name, phone: editCustomer.phone, email: editCustomer.email ?? "",
    gender: editCustomer.gender, dateOfBirth: editCustomer.dateOfBirth ?? "", notes: editCustomer.notes ?? "",
  } : EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const set = useCallback((field: string, value: string) => setForm((p) => ({ ...p, [field]: value })), []);
  const actionId = editCustomer ? "crm_edit" : "crm_add";
  const actionLabel = editCustomer ? "Edit Data Pelanggan" : "Tambah Pelanggan Baru";
  function resetForm() { setForm(EMPTY_FORM); }
  function canSave() { return isSuperAdmin || hasActionPermission(user.role, actionId, actionPermissionMatrix); }
  const handleSave = useCallback(() => {
    if (!canSave()) { toast("Tidak memiliki izin.", "error"); return; }
    if (!form.name.trim()) { toast("Nama pelanggan wajib diisi.", "error"); return; }
    if (!form.phone.trim()) { toast("Nomor telepon wajib diisi.", "error"); return; }
    const doSave = () => { setSaving(true); setTimeout(() => {
      toast(actionLabel + " berhasil.", "success"); setSaving(false); resetForm(); onOpenChange(false); onSaved?.();
    }, 400); };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [form, isSuperAdmin, user.role, actionPermissionMatrix, actionLabel, toast, onOpenChange, onSaved]);
  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="w-[92vw] max-w-lg rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editCustomer ? "Edit Data Pelanggan" : "+ Tambah Pelanggan Baru"}</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-2"><Label>Nama Lengkap *</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Andi Pratama" /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Telepon / WhatsApp *</Label><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="0812-3456-7890" /></div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="andi@email.com" /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Tanggal Lahir</Label><Input type="date" value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} /></div>
            <div className="space-y-2"><Label>Gender</Label><Select value={form.gender} onChange={(e) => set("gender", e.target.value)}><option value="MALE">Laki-laki</option><option value="FEMALE">Perempuan</option><option value="OTHER">Lainnya</option></Select></div>
          </div>
          <div className="space-y-2"><Label>Catatan</Label><Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Catatan tentang pelanggan..." className="min-h-[48px]" /></div>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving}>{saving ? "Menyimpan..." : editCustomer ? "Simpan Perubahan" : "Tambah Pelanggan"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId={actionId} actionLabel={actionLabel} onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}
