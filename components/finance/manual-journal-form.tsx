"use client";

import { useCallback, useMemo, useState } from "react";
import { Plus, Trash2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { cn, formatRupiah } from "@/lib/utils";
import { DEMO_COA } from "@/lib/finance/demo";
import { filterActiveAccounts } from "@/lib/finance/rules";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";

interface JournalLineDraft { id: string; accountId: string; debit: number; credit: number; description: string }
let _lc = 0;
function nextLineId() { return "jld-" + Date.now() + "-" + ++_lc; }
function emptyLine(): JournalLineDraft { return { id: nextLineId(), accountId: "", debit: 0, credit: 0, description: "" } }
interface ManualJournalFormProps { open: boolean; onOpenChange: (open: boolean) => void; onSaved?: () => void }

export function ManualJournalForm({ open, onOpenChange, onSaved }: ManualJournalFormProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const accounts = useMemo(() => filterActiveAccounts(DEMO_COA), []);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<JournalLineDraft[]>([emptyLine(), emptyLine()]);
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const totalDebit = useMemo(() => lines.reduce((s, l) => s + (l.debit || 0), 0), [lines]);
  const totalCredit = useMemo(() => lines.reduce((s, l) => s + (l.credit || 0), 0), [lines]);
  const isBalanced = totalDebit > 0 && totalDebit === totalCredit;
  const filledLines = lines.filter((l) => l.accountId && (l.debit > 0 || l.credit > 0));
  function addLine() { setLines((p) => [...p, emptyLine()]); }
  function removeLine(id: string) { if (lines.length <= 2) { toast("Minimal 2 baris.", "error"); return; } setLines((p) => p.filter((l) => l.id !== id)); }
  function updateLine(id: string, field: keyof JournalLineDraft, value: string | number) {
    setLines((p) => p.map((l) => { if (l.id !== id) return l; const u = { ...l, [field]: value }; if (field === "debit" && Number(value) > 0) u.credit = 0; if (field === "credit" && Number(value) > 0) u.debit = 0; return u; }));
  }
  function resetForm() { setDate(new Date().toISOString().slice(0, 10)); setReference(""); setDescription(""); setLines([emptyLine(), emptyLine()]); }
  const handleSave = useCallback(() => {
    if (!(isSuperAdmin || hasActionPermission(user.role, "finance_add", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (!description.trim()) { toast("Keterangan wajib diisi.", "error"); return; }
    if (filledLines.length < 2) { toast("Minimal 2 baris jurnal.", "error"); return; }
    if (!isBalanced) { toast("Debit harus sama dengan Kredit.", "error"); return; }
    const doSave = () => { setSaving(true); setTimeout(() => { toast("Jurnal berhasil disimpan.", "success"); setSaving(false); resetForm(); onOpenChange(false); onSaved?.(); }, 400); };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [description, filledLines.length, isBalanced, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);
  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Jurnal Penyesuaian Manual</DialogTitle><p className="text-[11px] text-slate-500">Double-entry. Debit = Kredit.</p></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Tanggal</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div className="space-y-2"><Label>Nomor Referensi</Label><Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="REF-20260926-001" /></div>
          </div>
          <div className="space-y-2"><Label>Keterangan Transaksi</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Deskripsi jurnal..." className="min-h-[64px]" /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between"><Label>Baris Jurnal</Label><Button type="button" variant="glass" size="sm" onClick={addLine}><Plus className="h-3 w-3" /> Tambah</Button></div>
            <div className="rounded-xl border border-white/15 overflow-x-auto">
              {/* Desktop header */}
              <div className="hidden sm:grid grid-cols-[1fr_110px_110px_100px_32px] gap-2 bg-white/5 px-3 py-2 text-[10px] font-semibold uppercase text-slate-500"><span>Akun</span><span className="text-right">Debit</span><span className="text-right">Kredit</span><span>Ket.</span><span></span></div>
              {lines.map((line) => (<div key={line.id} className="border-t border-white/10 px-3 py-2 space-y-2 sm:grid sm:grid-cols-[1fr_110px_110px_100px_32px] sm:gap-2 sm:items-center sm:space-y-0">
                <Select value={line.accountId} onChange={(e) => updateLine(line.id, "accountId", e.target.value)} className="text-[11px] h-8"><option value="">Pilih Akun...</option>{accounts.map((a) => (<option key={a.id} value={a.id}>{a.code} - {a.name}</option>))}</Select>
                <div className="grid grid-cols-2 gap-2 sm:contents">
                  <Input type="number" min={0} value={line.debit || ""} onChange={(e) => updateLine(line.id, "debit", Number(e.target.value))} placeholder="Debit" className={cn("text-[11px] h-8 text-right", line.debit > 0 && "border-cyan-400/40")} />
                  <Input type="number" min={0} value={line.credit || ""} onChange={(e) => updateLine(line.id, "credit", Number(e.target.value))} placeholder="Kredit" className={cn("text-[11px] h-8 text-right", line.credit > 0 && "border-amber-400/40")} />
                </div>
                <div className="grid grid-cols-[1fr_32px] gap-2 sm:contents">
                  <Input value={line.description} onChange={(e) => updateLine(line.id, "description", e.target.value)} placeholder="Keterangan opsional" className="text-[11px] h-8" />
                  <button type="button" onClick={() => removeLine(line.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-500/15 hover:text-red-500 sm:h-7 sm:w-7"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>))}
            </div>
            <div className="flex items-center justify-end gap-6 rounded-xl border border-white/15 bg-white/5 px-4 py-2">
              <div className="text-right"><span className="text-[10px] uppercase text-slate-500">Debit</span><p className="text-sm font-bold tabular-nums text-cyan-600 dark:text-cyan-400">{formatRupiah(totalDebit)}</p></div>
              <div className="text-right"><span className="text-[10px] uppercase text-slate-500">Kredit</span><p className="text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">{formatRupiah(totalCredit)}</p></div>
              <div>{isBalanced ? <span className="text-[11px] font-semibold text-emerald-500">Seimbang</span> : <span className="flex items-center gap-1 text-[11px] text-red-500"><AlertCircle className="h-3 w-3" />Selisih {formatRupiah(Math.abs(totalDebit - totalCredit))}</span>}</div>
            </div>
          </div>
        </div>
        <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><Button variant="primary" onClick={handleSave} disabled={saving || !isBalanced || filledLines.length < 2}>{saving ? "Menyimpan..." : "Simpan Jurnal"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="finance_manual_journal" actionLabel="Membuat Jurnal Penyesuaian Manual" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}
