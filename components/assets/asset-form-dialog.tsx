"use client";

import { useCallback, useState } from "react";
import { Plus, Pencil } from "lucide-react";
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
  name: "",
  description: "",
  category: "FURNITURE",
  branchId: "br-sudirman",
  purchaseDate: new Date().toISOString().slice(0, 10),
  purchasePrice: 0,
  salvageValue: 0,
  usefulLifeMonths: 60,
  condition: "GOOD",
  location: "",
  serialNumber: "",
  warrantyExpiry: "",
};

const BRANCHES = ["br-sudirman", "br-kemang", "br-dago", "br-seminyak"];
const BRANCH_NAMES: Record<string, string> = {
  "br-sudirman": "BarberX Flagship Sudirman",
  "br-kemang": "BarberX Kemang Village",
  "br-dago": "BarberX Dago Heritage",
  "br-seminyak": "BarberX Seminyak Beach",
};
const CONDITIONS: AssetCondition[] = ["EXCELLENT", "GOOD", "FAIR", "POOR", "DISPOSED"];
const CONDITION_LABELS: Record<AssetCondition, string> = {
  EXCELLENT: "Sangat Baik",
  GOOD: "Baik",
  FAIR: "Cukup",
  POOR: "Buruk",
  DISPOSED: "Dihentikan / Disposed",
};

export function AssetFormDialog({ open, onOpenChange, editAsset, onSaved }: AssetFormDialogProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [form, setForm] = useState<DraftAsset>(() =>
    editAsset
      ? {
          name: editAsset.name,
          description: editAsset.description ?? "",
          category: editAsset.category,
          branchId: editAsset.branchId,
          purchaseDate: editAsset.purchaseDate,
          purchasePrice: editAsset.purchasePrice,
          salvageValue: editAsset.salvageValue,
          usefulLifeMonths: editAsset.usefulLifeMonths,
          condition: editAsset.condition,
          location: editAsset.location ?? "",
          serialNumber: editAsset.serialNumber ?? "",
          warrantyExpiry: editAsset.warrantyExpiry ?? "",
        }
      : EMPTY_FORM
  );
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const set = useCallback((field: string, value: unknown) => {
    setForm((p) => ({ ...p, [field]: value }));
  }, []);

  const actionId = editAsset ? "assets_edit" : "assets_add";
  const actionLabel = editAsset ? "Edit Data Aset" : "Registrasi Aset Baru";

  function resetForm() {
    setForm(EMPTY_FORM);
  }

  const handleSave = useCallback(() => {
    const canSave = isSuperAdmin || hasActionPermission(user.role, actionId, actionPermissionMatrix);
    if (!canSave) {
      toast("Tidak memiliki izin registrasi/edit aset.", "error");
      return;
    }
    if (!form.name.trim()) {
      toast("Nama aset wajib diisi.", "error");
      return;
    }
    if (form.purchasePrice <= 0) {
      toast("Harga perolehan harus lebih besar dari 0.", "error");
      return;
    }

    const doSave = () => {
      setSaving(true);
      setTimeout(() => {
        toast(`${actionLabel} berhasil disimpan.`, "success");
        setSaving(false);
        resetForm();
        onOpenChange(false);
        onSaved?.();
      }, 400);
    };

    if (isSuperAdmin) {
      doSave();
      return;
    }

    setPendingAction(() => doSave);
    setPinOpen(true);
  }, [form.name, form.purchasePrice, actionLabel, toast, onOpenChange, onSaved, isSuperAdmin, user.role, actionId, actionPermissionMatrix]);

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!o) resetForm();
          onOpenChange(o);
        }}
      >
        <DialogContent className="w-[92vw] max-w-xl rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              {editAsset ? (
                <>
                  <Pencil className="h-4 w-4 text-cyan-400" /> Edit Data Aset
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 text-cyan-400" /> Registrasi Aset Baru
                </>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-1.5 text-xs">
            {/* Nama & Kategori */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Nama Aset *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="mis. Kursi Barber Hydraulic BarberX"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Kategori Aset</Label>
                <Select
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  className="h-9 text-xs"
                >
                  {(Object.keys(ASSET_CATEGORY_META) as AssetCategory[]).map((c) => (
                    <option key={c} value={c}>
                      {ASSET_CATEGORY_META[c].label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {/* Cabang & Kondisi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Cabang Penempatan</Label>
                <Select
                  value={form.branchId}
                  onChange={(e) => set("branchId", e.target.value)}
                  className="h-9 text-xs"
                >
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {BRANCH_NAMES[b]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Kondisi Aset</Label>
                <Select
                  value={form.condition}
                  onChange={(e) => set("condition", e.target.value)}
                  className="h-9 text-xs"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {CONDITION_LABELS[c]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            {/* Tanggal Beli & Harga Beli */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Tanggal Perolehan (Beli)</Label>
                <Input
                  type="date"
                  value={form.purchaseDate}
                  onChange={(e) => set("purchaseDate", e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Harga Perolehan (Rp) *</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.purchasePrice || ""}
                  onChange={(e) => set("purchasePrice", Number(e.target.value))}
                  placeholder="mis. 4500000"
                  className="h-9 text-xs font-bold"
                />
              </div>
            </div>

            {/* Nilai Residu & Masa Manfaat */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Nilai Sisa / Residu (Rp)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.salvageValue || ""}
                  onChange={(e) => set("salvageValue", Number(e.target.value))}
                  placeholder="mis. 500000"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Masa Manfaat (Bulan)</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.usefulLifeMonths}
                  onChange={(e) => set("usefulLifeMonths", Number(e.target.value))}
                  placeholder="60 (5 tahun)"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Lokasi Detail & Serial Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Lokasi Spesifik</Label>
                <Input
                  value={form.location}
                  onChange={(e) => set("location", e.target.value)}
                  placeholder="mis. Station 1 / Ruang Treatment"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Nomor Seri (Serial Number)</Label>
                <Input
                  value={form.serialNumber}
                  onChange={(e) => set("serialNumber", e.target.value)}
                  placeholder="mis. SN-CH-9921"
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>

            {/* Deskripsi */}
            <div className="space-y-1">
              <Label className="text-xs">Deskripsi / Catatan Tambahan</Label>
              <Textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Spesifikasi teknis, garansi, atau catatan kondisi..."
                className="min-h-[54px] text-xs resize-none"
              />
            </div>
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <DialogClose asChild>
              <Button variant="ghost" className="w-full sm:w-auto text-xs">
                Batal
              </Button>
            </DialogClose>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={saving}
              className="w-full sm:w-auto text-xs font-bold"
            >
              {saving ? "Menyimpan..." : editAsset ? "Simpan Perubahan" : "Registrasi Aset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SupervisorPinModal
        open={pinOpen}
        onOpenChange={setPinOpen}
        actionId={actionId}
        actionLabel={actionLabel}
        onAuthorized={() => {
          pendingAction?.();
          setPendingAction(null);
        }}
      />
    </>
  );
}
