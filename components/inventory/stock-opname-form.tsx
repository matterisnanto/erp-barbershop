"use client";

import { useCallback, useState } from "react";
import { ClipboardList, AlertTriangle } from "lucide-react";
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

interface StockOpnameFormProps { open: boolean; onOpenChange: (open: boolean) => void; onSaved?: () => void }
interface OpnameLine { id: string; sku: string; name: string; systemStock: number; actualStock: number; notes: string }

const DEMO_OPNAME_LINES: Omit<OpnameLine, "notes">[] = [
  { id:"so-001", sku:"PMD-001", name:"Pomade Matte 80gr", systemStock:48, actualStock:48 },
  { id:"so-002", sku:"PMD-002", name:"Pomade Classic 100gr", systemStock:8, actualStock:8 },
  { id:"so-003", sku:"SHP-001", name:"Shampoo Keratin 500ml", systemStock:15, actualStock:13 },
  { id:"so-004", sku:"SLT-001", name:"Silet Feather Hi-Sharp", systemStock:120, actualStock:118 },
  { id:"so-005", sku:"SPF-001", name:"Hair Spray Strong Hold", systemStock:22, actualStock:22 },
  { id:"so-006", sku:"SAN-001", name:"Sanitizer Spray 250ml", systemStock:3, actualStock:3 },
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
  function resetForm() { setLines(DEMO_OPNAME_LINES.map((l) => ({ ...l, notes: "" }))); setNotes(""); }
  const handleSave = useCallback(() => {
    if (!(isSuperAdmin || hasActionPermission(user.role, "inventory_edit", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (mismatches.length === 0) { toast("Tidak ada selisih stok.", "error"); return; }
    const doSave = () => { setSaving(true); setTimeout(() => { toast(`Stock opname selesai. ${mismatches.length} item selisih.`, "success"); setSaving(false); resetForm(); onOpenChange(false); onSaved?.(); }, 400); };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [lines, mismatches.length, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);

  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5 text-cyan-500" /> Stock Opname</DialogTitle>
          <p className="text-[11px] text-slate-500">Verifikasi stok fisik vs sistem.</p>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="rounded-xl border border-white/15 overflow-hidden">
            <div className="grid grid-cols-[1fr_80px_80px_80px_120px] gap-2 bg-white/5 px-3 py-2 text-[10px] font-semibold uppercase text-slate-500">
              <span>Produk</span><span className="text-right">Sistem</span><span className="text-right">Fisik</span><span className="text-right">Selisih</span><span>Catatan</span>
            </div>
            {lines.map((line) => {
              const diff = line.actualStock - line.systemStock;
              return (
                <div key={line.id} className="grid grid-cols-[1fr_80px_80px_80px_120px] gap-2 border-t border-white/10 px-3 py-2 items-center">
                  <div><span className="text-xs font-medium text-slate-900 dark:text-white">{line.name}</span><span className="block text-[10px] text-slate-500">{line.sku}</span></div>
                  <span className="text-right text-xs tabular-nums text-slate-600 dark:text-slate-400">{line.systemStock}</span>
                  <Input type="number" min={0} value={line.actualStock} onChange={(e) => updateLine(line.id, "actualStock", Number(e.target.value))} className={cn("text-[11px] h-8 text-right", diff !== 0 && "border-amber-400/50")} />
                  <span className={cn("text-right text-xs font-semibold tabular-nums", diff > 0 ? "text-emerald-500" : diff < 0 ? "text-red-500" : "text-slate-400")}>{diff > 0 ? "+" : ""}{diff}</span>
                  <Input value={line.notes} onChange={(e) => updateLine(line.id, "notes", e.target.value)} placeholder="Opsional" className="text-[11px] h-8" />
                </div>
              );
            })}
          </div>
          <div className="space-y-2"><Label>Catatan Umum</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Keterangan..." className="min-h-[48px]" /></div>
          <div className={cn("flex items-center justify-between rounded-xl border bg-white/5 px-4 py-2", mismatches.length > 0 ? "border-amber-400/30" : "border-white/15")}>
            <span className="text-xs text-slate-500">{mismatches.length} item selisih</span>
            <span className={cn("text-sm font-bold tabular-nums", totalDiff > 0 ? "text-emerald-500" : totalDiff < 0 ? "text-red-500" : "text-slate-400")}>Total: {totalDiff > 0 ? "+" : ""}{totalDiff}</span>
          </div>
          {mismatches.length === 0 && <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-400/20 p-3 text-xs text-emerald-700 dark:text-emerald-300"><AlertTriangle className="h-4 w-4" /> Semua stok cocok.</div>}
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving || mismatches.length === 0}>{saving ? "Menyimpan..." : "Simpan Opname"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="inventory_edit" actionLabel="Stock Opname" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}
