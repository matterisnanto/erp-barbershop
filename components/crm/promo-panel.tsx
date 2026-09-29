"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Timer, Zap, Calendar, Tag, CheckCircle2, XCircle, Plus, Pencil, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { PromoFormDialog } from "@/components/crm/promo-form-dialog";
import { DEMO_HAPPY_HOUR_PROMOS } from "@/lib/crm/demo";
import { isHappyHourActive } from "@/lib/crm/rules";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";
import type { DayOfWeek, HappyHourPromo } from "@/lib/crm/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const DAY_LABELS: Record<DayOfWeek, string> = { MON: "Senin", TUE: "Selasa", WED: "Rabu", THU: "Kamis", FRI: "Jumat", SAT: "Sabtu", SUN: "Minggu" };

export function PromoPanel() {
  const now = new Date();
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [formOpen, setFormOpen] = useState(false);
  const [editPromo, setEditPromo] = useState<HappyHourPromo | null>(null);
  const [delTarget, setDelTarget] = useState<HappyHourPromo | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  function openAdd() {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_add", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    setEditPromo(null); setFormOpen(true);
  }
  function openEdit(p: HappyHourPromo) {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_edit", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    setEditPromo(p); setFormOpen(true);
  }
  function openDelete(p: HappyHourPromo) {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_delete", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    const doDel = () => setDelTarget(p);
    if (isSuperAdmin) { doDel(); return; }
    setPendingAction(() => doDel); setPinOpen(true);
  }
  function confirmDelete() { toast("Promo berhasil dihapus.", "success"); setDelTarget(null); }

  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <Card className="glass-card">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Timer className="h-4 w-4 text-amber-500" />
            Happy Hour Promo Engine
          </CardTitle>
          <Button variant="glass" size="sm" onClick={openAdd}><Plus className="h-3 w-3" /> Tambah Promo</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Diskon otomatis diterapkan di POS saat pelanggan datang pada jam/hari yang ditentukan. Berikut status promo saat ini:
          </p>
          {DEMO_HAPPY_HOUR_PROMOS.map((promo) => (
            <PromoCard key={promo.id} promo={promo} now={now} onEdit={openEdit} onDelete={openDelete} />
          ))}
        </CardContent>
      </Card>

      <PromoFormDialog open={formOpen} onOpenChange={setFormOpen} editPromo={editPromo} />

      <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
        <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6">
          <DialogHeader><DialogTitle className="text-red-600 dark:text-red-400">Hapus Promo?</DialogTitle></DialogHeader>
          <p className="text-sm text-slate-600 dark:text-slate-400">Yakin hapus promo <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</span>?</p>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <DialogClose asChild><Button variant="destructive" onClick={confirmDelete}>Hapus</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="crm_delete" actionLabel="Hapus Promo" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
    </motion.div>
  );
}

function PromoCard({ promo, now, onEdit, onDelete }: { promo: HappyHourPromo; now: Date; onEdit?: (p: HappyHourPromo) => void; onDelete?: (p: HappyHourPromo) => void }) {
  const active = isHappyHourActive(promo, now);
  const daysText = promo.days.length === 0 ? "Setiap hari" : promo.days.map((d) => DAY_LABELS[d]).join(", ");
  const servicesText = promo.applicableServices.length === 0 ? "Semua layanan" : promo.applicableServices.join(", ");

  return (
    <div className={cn("rounded-xl border p-3 transition-all", active ? "border-emerald-400/30 bg-emerald-400/5" : "border-white/10 bg-white/5")}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          {active ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-slate-400" />}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{promo.name}</h4>
            <p className="text-[10px] text-slate-500">{promo.description}</p>
          </div>
        </div>
        <Badge variant={active ? "success" : "glass"} className="shrink-0 text-[10px]">{active ? "AKTIF SEKARANG" : "Nonaktif"}</Badge>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
        <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-amber-500" />Diskon {promo.discountPercent}%</span>
        <span className="flex items-center gap-1"><Timer className="h-3 w-3 text-cyan-500" />{promo.startTime} - {promo.endTime}</span>
        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{daysText}</span>
        <span className="flex items-center gap-1"><Tag className="h-3 w-3" />{servicesText}</span>
      </div>
      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
        <span>Digunakan {promo.usageCount} kali</span>
        <div className="flex gap-1">
          {onEdit && <button onClick={() => onEdit(promo)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 transition-colors"><Pencil className="h-3 w-3" /> Edit</button>}
          {onDelete && <button onClick={() => onDelete(promo)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"><Trash2 className="h-3 w-3" /> Hapus</button>}
        </div>
      </div>
    </div>
  );
}
