"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { ClipboardCheck, CheckCircle2, XCircle, MinusCircle, AlertTriangle, Shield } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { DEMO_SOP_INSPECTIONS } from "@/lib/quality-control/demo";
import { DEFAULT_SOP_CHECKLIST, SOP_CATEGORY_META, inspectionPassRate } from "@/lib/quality-control/rules";
import { formatDate } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { useToast } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";
import type { SOPCategory, ChecklistStatus } from "@/lib/quality-control/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };
const STATUS_ICON: Record<ChecklistStatus, typeof CheckCircle2> = { PASS: CheckCircle2, FAIL: XCircle, "N/A": MinusCircle };
const STATUS_COLOR: Record<ChecklistStatus, string> = { PASS: "text-emerald-500", FAIL: "text-red-500", "N/A": "text-slate-400" };
type Tab = "INSPECTIONS" | "NEW_FORM";

export function SOPPanel() {
  const [tab, setTab] = useState<Tab>("INSPECTIONS");
  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <div className="flex gap-2">
        {[{ id: "INSPECTIONS" as Tab, label: "Riwayat Inspeksi" }, { id: "NEW_FORM" as Tab, label: "Form Checklist SOP" }].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn("rounded-xl px-4 py-2 text-xs font-semibold transition-all", tab === t.id ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30" : "glass-button text-slate-700 dark:text-slate-300")}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "INSPECTIONS" && <InspectionHistory />}
      {tab === "NEW_FORM" && <SOPChecklistForm />}
    </motion.div>
  );
}

function InspectionHistory() {
  return (
    <Card className="glass-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <ClipboardCheck className="h-4 w-4 text-cyan-500" />Riwayat Inspeksi SOP
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {DEMO_SOP_INSPECTIONS.map((insp) => {
          const passRate = inspectionPassRate(insp.items);
          return (
            <div key={insp.id} className={cn("rounded-xl border p-3", insp.overallStatus === "PASS" ? "border-emerald-400/20 bg-emerald-400/5" : "border-red-400/20 bg-red-400/5")}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{insp.branchName}</span>
                    <Badge variant={insp.overallStatus === "PASS" ? "success" : "danger"} className="px-1.5 py-0 text-[10px]">{insp.overallStatus}</Badge>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{insp.inspectorName} · {formatDate(insp.inspectionDate)}</div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{passRate}%</span>
                  <span className="block text-[9px] text-slate-500">pass rate</span>
                </div>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className={cn("h-full rounded-full", passRate >= 90 ? "bg-emerald-400" : "bg-red-400")} style={{ width: `${passRate}%` }} />
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                <span>{insp.passedChecks}/{insp.totalChecks} checks passed</span>
                <span>{insp.failedChecks} gagal</span>
              </div>
              {insp.notes && <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-400 italic">{insp.notes}</div>}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

const CATEGORIES: SOPCategory[] = ["HYGIENE", "SANITASI_ALAT", "KEBERSIHAN_RUANGAN", "PROTOKOL_K3", "PELAYANAN_PELANGGAN"];

function SOPChecklistForm() {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [statuses, setStatuses] = useState<Record<string, ChecklistStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const setStatus = (itemId: string, status: ChecklistStatus) => setStatuses((prev) => ({ ...prev, [itemId]: status }));
  const totalChecked = Object.keys(statuses).length;
  const passedCount = Object.values(statuses).filter((s) => s === "PASS").length;
  const failedCount = Object.values(statuses).filter((s) => s === "FAIL").length;
  function handleSave() {
    if (!(isSuperAdmin || hasActionPermission(user.role, "qc_add", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    const doSave = () => { setSubmitted(true); toast("Hasil inspeksi SOP berhasil disimpan.", "success"); };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }
  return (
    <>
    <Card className="glass-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <Shield className="h-4 w-4 text-emerald-500" />Form Checklist Audit SOP
        </CardTitle>
        <p className="text-[11px] text-slate-500">Isi checklist kebersihan & sanitasi alat sebelum jam operasional.</p>
      </CardHeader>
      <CardContent className="space-y-2 sm:space-y-4">
        {totalChecked > 0 && (
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2 text-[11px]">
            <span className="text-slate-500">Progress: {totalChecked}/{DEFAULT_SOP_CHECKLIST.length}</span>
            {passedCount > 0 && <span className="text-emerald-500">{passedCount} PASS</span>}
            {failedCount > 0 && <span className="text-red-500">{failedCount} FAIL</span>}
          </div>
        )}
        {CATEGORIES.map((cat) => {
          const meta = SOP_CATEGORY_META[cat];
          const items = DEFAULT_SOP_CHECKLIST.filter((i) => i.category === cat);
          return (
            <div key={cat} className="space-y-1.5">
              <div className="flex items-center gap-2 border-b border-white/10 pb-1">
                <Badge variant={meta.variant as "success" | "cyan" | "warning" | "danger" | "glass"} className="px-1.5 py-0 text-[10px]">{meta.label}</Badge>
              </div>
              {items.map((item) => {
                const st = statuses[item.id];
                const Icon = STATUS_ICON[st ?? "N/A"];
                return (
                  <div key={item.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-white/5">
                    <Icon className={cn("h-4 w-4 shrink-0", STATUS_COLOR[st ?? "N/A"])} />
                    <div className="flex-1 min-w-0">
                      <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                      {item.isRequired && <span className="ml-1 text-[9px] text-red-400">*</span>}
                      <span className="block text-[10px] text-slate-500 truncate">{item.description}</span>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {(["PASS", "FAIL", "N/A"] as ChecklistStatus[]).map((s) => (
                        <button key={s} onClick={() => setStatus(item.id, s)} className={cn("rounded-lg px-2 py-0.5 text-[10px] font-semibold transition-all", st === s ? (s === "PASS" ? "bg-emerald-500/20 text-emerald-700 border border-emerald-400/30" : s === "FAIL" ? "bg-red-500/20 text-red-700 border border-red-400/30" : "bg-slate-500/20 text-slate-500 border border-slate-400/30") : "text-slate-500 hover:bg-white/10")}>
                          {s}
                        </button>
                      ))}
                    </div>
                    <input type="text" placeholder="Catatan" value={notes[item.id] ?? ""} onChange={(e) => setNotes((p) => ({ ...p, [item.id]: e.target.value }))} className="w-24 rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-700 dark:text-slate-300 focus:border-cyan-400/50 focus:outline-none" />
                  </div>
                );
              })}
            </div>
          );
        })}
        {failedCount > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-400/20 p-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />{failedCount} item gagal — segera perbaiki.
          </div>
        )}
        {totalChecked === DEFAULT_SOP_CHECKLIST.length && (
          <button onClick={handleSave} className={cn("w-full rounded-xl px-4 py-2 text-xs font-semibold transition-all", submitted ? "bg-emerald-500/20 text-emerald-700 border border-emerald-400/30" : "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30 hover:bg-cyan-500/30")}>
            {submitted ? "✓ Tersimpan" : "Simpan Hasil Inspeksi"}
          </button>
        )}
      </CardContent>
    </Card>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="qc_sop_inspection" actionLabel="Menyimpan Hasil Inspeksi SOP" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
    </>
  );
}
