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
import { ASSET_CATEGORY_META } from "@/lib/assets/rules";
import type { Asset, AssetCategory, AssetCondition, DraftAsset } from "@/lib/assets/types";

interface AssetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editAsset?: Asset | null;
  onSaved?: () => void;
}

const EMPTY_FORM: DraftAsset = {
  name: "", description: "", category: "FURNITURE", branchId: "br-sudirman",
  purchaseDate: new Date().toISOString().slice(0, 10), purchasePrice: 0,
  salvageValue: 0, usefulLifeMonths: 60, condition: "GOOD",
  location: "", serialNumber: "", warrantyExpiry: "",
};
const BRANCHES = ["br-sudirman", "br-kemang", "br-dago", "br-seminyak"];
const BRANCH_NAMES: Record<string, string> = { "br-sudirman": "Sudirman", "br-kemang": "Kemang", "br-dago": "Dago", "br-seminyak": "Seminyak" };
const CONDITIONS: AssetCondition[] = ["EXCELLENT", "GOOD", "FAIR", "POOR", "DISPOSED"];
const CONDITION_LABELS: Record<AssetCondition, string> = { EXCELLENT: "Sangat Baik", GOOD: "Baik", FAIR: "Cukup", POOR: "Buruk", DISPOSED: "Dibuang" };

export function AssetFormDialog({ open, onOpenChange, editAsset, onSaved }: AssetFormDialogProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [form, setForm] = useState<DraftAsset>(() => editAsset ? {
    name: editAsset.name, description: editAsset.description ?? "", category: editAsset.category,
    branchId: editAsset.branchId, purchaseDate: editAsset.purchaseDate, purchasePrice: editAsset.purchasePrice,
    salvageValue: editAsset.salvageValue, usefulLifeMonths: editAsset.usefulLifeMonths,
    condition: editAsset.condition, location: editAsset.location ?? "", serialNumber: editAsset.serialNumber ?? "",
    warrantyExpiry: editAsset.warrantyExpiry ?? "",
  } : EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const set = useCallback((field: string, value: unknown) => setForm((p) => ({ ...p, [field]: value })), []);
  const actionId = editAsset ? "assets_edit" : "assets_add";
  const actionLabel = editAsset ? "Edit Data Aset" : "Registrasi Aset Baru";

  function resetForm() { setForm(EMPTY_FORM); }
  function canSave() { return isSuperAdmin || hasActionPermission(user.role, actionId, actionPermissionMatrix); }
  const handleSave = useCallback(() => {
    if (!canSave()) { toast("Tidak memiliki izin.", "error"); return; }
    if (!form.name.trim()) { toast("Nama aset wajib diisi.", "error"); return; }
    if (form.purchasePrice <= 0) { toast("Harga perolehan harus > 0.", "error"); return; }
    const doSave = () => { setSaving(true); setTimeout(() => {
      toast(actionLabel + " berhasil.", "success"); setSaving(false); resetForm(); onOpenChange(false); onSaved?.();
    }, 400); };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [form, isSuperAdmin, user.role, actionPermissionMatrix, actionLabel, toast, onOpenChange, onSaved]);
  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editAsset ? "Edit Aset" : "+ Registrasi Aset Baru"}</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2"><Label>Nama Aset *</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Kursi Pangkas Hydraulic" /></div>
          <div className="space-y-2"><Label>Deskripsi</Label><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Deskripsi aset..." className="min-h-[48px]" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Kategori</Label><Select value={form.category} onChange={(e) => set("category", e.target.value)}>{(Object.keys(ASSET_CATEGORY_META) as AssetCategory[]).map((c) => <option key={c} value={c}>{ASSET_CATEGORY_META[c].label}</option>)}</Select></div>
            <div className="space-y-2"><Label>Cabang</Label><Select value={form.branchId} onChange={(e) => set("branchId", e.target.value)}>{BRANCHES.map((b) => <option key={b} value={b}>{BRANCH_NAMES[b]}</option>)}</Select></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Tanggal Beli</Label><Input type="date" value={form.purchaseDate} onChange={(e) => set("purchaseDate", e.target.value)} /></div>
            <div className="space-y-2"><Label>Kondisi</Label><Select value={form.condition} onChange={(e) => set("condition", e.target.value)}>{CONDITIONS.map((c) => <option key={c} value={c}>{CONDITION_LABELS[c]}</option>)}</Select></div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2"><Label>Harga Perolehan *</Label><Input type="number" min={0} value={form.purchasePrice || ""} onChange={(e) => set("purchasePrice", Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Salvage Value</Label><Input type="number" min={0} value={form.salvageValue || ""} onChange={(e) => set("salvageValue", Number(e.target.value))} /></div>
            <div className="space-y-2"><Label>Masa Manfaat (bln)</Label><Input type="number" min={1} value={form.usefulLifeMonths} onChange={(e) => set("usefulLifeMonths", Number(e.target.value))} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Lokasi</Label><Input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="Station 1" /></div>
            <div className="space-y-2"><Label>Serial Number</Label><Input value={form.serialNumber} onChange={(e) => set("serialNumber", e.target.value)} placeholder="SN-001" /></div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving}>{saving ? "Menyimpan..." : editAsset ? "Simpan Perubahan" : "Registrasi Aset"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId={actionId} actionLabel={actionLabel} onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}
