"use client";

import { useCallback, useState } from "react";
import { ClipboardList, AlertTriangle, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";

interface StockOpnameFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}

interface OpnameLine {
  id: string;
  sku: string;
  name: string;
  systemStock: number;
  actualStock: number;
  notes: string;
}

const DEMO_OPNAME_LINES: Omit<OpnameLine, "notes">[] = [
  { id: "so-001", sku: "PMD-001", name: "Pomade Matte 80gr", systemStock: 48, actualStock: 48 },
  { id: "so-002", sku: "PMD-002", name: "Pomade Classic 100gr", systemStock: 8, actualStock: 8 },
  { id: "so-003", sku: "SHP-001", name: "Shampoo Keratin 500ml", systemStock: 15, actualStock: 13 },
  { id: "so-004", sku: "SLT-001", name: "Silet Feather Hi-Sharp", systemStock: 120, actualStock: 118 },
  { id: "so-005", sku: "SPF-001", name: "Hair Spray Strong Hold", systemStock: 22, actualStock: 22 },
  { id: "so-006", sku: "SAN-001", name: "Sanitizer Spray 250ml", systemStock: 3, actualStock: 3 },
];

export function StockOpnameForm({ open, onOpenChange, onSaved }: StockOpnameFormProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";

  const [lines, setLines] = useState<OpnameLine[]>(DEMO_OPNAME_LINES.map((l) => ({ ...l, notes: "" })));
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const mismatches = lines.filter((l) => l.systemStock !== l.actualStock);
  const totalDiff = lines.reduce((s, l) => s + (l.actualStock - l.systemStock), 0);

  const updateLine = useCallback((id: string, field: keyof OpnameLine, value: string | number) => {
    setLines((p) => p.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
  }, []);

  const adjustQty = useCallback((id: string, delta: number) => {
    setLines((p) =>
      p.map((l) => {
        if (l.id !== id) return l;
        const next = Math.max(0, l.actualStock + delta);
        return { ...l, actualStock: next };
      })
    );
  }, []);

  function resetForm() {
    setLines(DEMO_OPNAME_LINES.map((l) => ({ ...l, notes: "" })));
    setNotes("");
  }

  const handleSave = useCallback(() => {
    if (!(isSuperAdmin || hasActionPermission(user.role, "inventory_edit", actionPermissionMatrix))) {
      toast("Tidak memiliki izin.", "error");
      return;
    }
    if (mismatches.length === 0) {
      toast("Tidak ada selisih stok.", "error");
      return;
    }
    const doSave = () => {
      setSaving(true);
      setTimeout(() => {
        toast(`Stock opname selesai. ${mismatches.length} item selisih.`, "success");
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
  }, [mismatches.length, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!o) resetForm();
          onOpenChange(o);
        }}
      >
        <DialogContent className="w-[92vw] max-w-2xl rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg font-bold">
              <ClipboardList className="h-5 w-5 text-cyan-500" /> Stock Opname Fisik
            </DialogTitle>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Verifikasi stok fisik vs sistem dengan penyesuaian cepat presisi jari.
            </p>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {/* Mobile Stacked Items (< sm) */}
            <div className="flex flex-col gap-2.5 sm:hidden">
              {lines.map((line) => {
                const diff = line.actualStock - line.systemStock;
                return (
                  <div
                    key={line.id}
                    className="space-y-2 rounded-xl border border-white/15 bg-white/5 p-3 dark:border-white/10"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{line.name}</p>
                        <p className="text-[10px] font-mono text-slate-500">{line.sku}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500 block">Sistem: {line.systemStock}</span>
                        <span
                          className={cn(
                            "text-xs font-bold tabular-nums",
                            diff > 0 ? "text-emerald-500" : diff < 0 ? "text-red-500" : "text-slate-400"
                          )}
                        >
                          Selisih: {diff > 0 ? `+${diff}` : diff}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Label className="text-[11px] text-slate-400 w-16 shrink-0">Fisik:</Label>
                      <div className="flex items-center gap-1.5 flex-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => adjustQty(line.id, -1)}
                          className="h-9 w-9 rounded-lg border border-white/20 bg-white/10 p-0 hover:bg-white/20 active:scale-95 shrink-0"
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Input
                          type="number"
                          min={0}
                          value={line.actualStock}
                          onChange={(e) => updateLine(line.id, "actualStock", Math.max(0, Number(e.target.value)))}
                          className={cn(
                            "h-9 text-center font-bold tabular-nums text-sm flex-1",
                            diff !== 0 && "border-amber-400/50 bg-amber-400/10"
                          )}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => adjustQty(line.id, 1)}
                          className="h-9 w-9 rounded-lg border border-white/20 bg-white/10 p-0 hover:bg-white/20 active:scale-95 shrink-0"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <Input
                      value={line.notes}
                      onChange={(e) => updateLine(line.id, "notes", e.target.value)}
                      placeholder="Catatan selisih (opsional)..."
                      className="text-[11px] h-8 bg-white/5"
                    />
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= sm) */}
            <div className="hidden sm:block rounded-xl border border-white/15 overflow-hidden">
              <div className="grid grid-cols-[1fr_75px_130px_75px_130px] gap-2 bg-white/5 px-3 py-2 text-[10px] font-semibold uppercase text-slate-500">
                <span>Produk</span>
                <span className="text-right">Sistem</span>
                <span className="text-center">Fisik (Opname)</span>
                <span className="text-right">Selisih</span>
                <span>Catatan</span>
              </div>
              {lines.map((line) => {
                const diff = line.actualStock - line.systemStock;
                return (
                  <div
                    key={line.id}
                    className="grid grid-cols-[1fr_75px_130px_75px_130px] gap-2 border-t border-white/10 px-3 py-2 items-center"
                  >
                    <div>
                      <span className="text-xs font-medium text-slate-900 dark:text-white block truncate">
                        {line.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">{line.sku}</span>
                    </div>
                    <span className="text-right text-xs tabular-nums text-slate-400">{line.systemStock}</span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => adjustQty(line.id, -1)}
                        className="h-7 w-7 rounded p-0 border border-white/20 hover:bg-white/10 shrink-0"
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <Input
                        type="number"
                        min={0}
                        value={line.actualStock}
                        onChange={(e) => updateLine(line.id, "actualStock", Math.max(0, Number(e.target.value)))}
                        className={cn(
                          "text-xs h-7 text-center font-semibold tabular-nums w-12 px-1",
                          diff !== 0 && "border-amber-400/50 bg-amber-400/10"
                        )}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => adjustQty(line.id, 1)}
                        className="h-7 w-7 rounded p-0 border border-white/20 hover:bg-white/10 shrink-0"
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <span
                      className={cn(
                        "text-right text-xs font-bold tabular-nums",
                        diff > 0 ? "text-emerald-500" : diff < 0 ? "text-red-500" : "text-slate-400"
                      )}
                    >
                      {diff > 0 ? `+${diff}` : diff}
                    </span>
                    <Input
                      value={line.notes}
                      onChange={(e) => updateLine(line.id, "notes", e.target.value)}
                      placeholder="Opsional"
                      className="text-[11px] h-7"
                    />
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Catatan General Opname</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Keterangan opname bulanan/mingguan..."
                className="min-h-[48px] text-xs"
              />
            </div>

            <div
              className={cn(
                "flex items-center justify-between rounded-xl border bg-white/5 px-3.5 py-2",
                mismatches.length > 0 ? "border-amber-400/30" : "border-white/15"
              )}
            >
              <span className="text-xs text-slate-400">{mismatches.length} item mengalami selisih</span>
              <span
                className={cn(
                  "text-sm font-bold tabular-nums",
                  totalDiff > 0 ? "text-emerald-500" : totalDiff < 0 ? "text-red-500" : "text-slate-400"
                )}
              >
                Total Selisih: {totalDiff > 0 ? `+${totalDiff}` : totalDiff}
              </span>
            </div>

            {mismatches.length === 0 && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-400/20 p-2.5 text-xs text-emerald-700 dark:text-emerald-300">
                <AlertTriangle className="h-4 w-4 shrink-0" /> Semua stok fisik sesuai dengan data sistem.
              </div>
            )}
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
            <DialogClose asChild>
              <Button variant="ghost" className="w-full sm:w-auto">
                Batal
              </Button>
            </DialogClose>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={saving || mismatches.length === 0}
              className="w-full sm:w-auto"
            >
              {saving ? "Menyimpan..." : "Simpan Stock Opname"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <SupervisorPinModal
        open={pinOpen}
        onOpenChange={setPinOpen}
        actionId="inventory_edit"
        actionLabel="Otorisasi PIN: Confirm Stock Opname Adjustment"
        onAuthorized={() => {
          pendingAction?.();
          setPendingAction(null);
        }}
      />
    </>
  );
}
