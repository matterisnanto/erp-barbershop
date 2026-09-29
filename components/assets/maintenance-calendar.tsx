"use client";

import { motion, type Variants } from "framer-motion";
import { CalendarClock, AlertTriangle, CheckCircle2, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_MAINTENANCE } from "@/lib/assets/demo";
import { MAINTENANCE_TYPE_META, MAINTENANCE_STATUS_META } from "@/lib/assets/rules";
import { formatRupiah, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const statusIcon: Record<string, typeof CheckCircle2> = {
  COMPLETED: CheckCircle2, SCHEDULED: Clock, IN_PROGRESS: Clock, OVERDUE: AlertTriangle,
};

export function MaintenanceCalendar() {
  const sorted = [...DEMO_MAINTENANCE].sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());
  const overdue = sorted.filter((m) => m.status === "OVERDUE");

  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      {overdue.length > 0 && <div className="rounded-xl border border-red-400/30 bg-red-500/10 p-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-red-600 dark:text-red-400">
          <AlertTriangle className="h-4 w-4" />
          {overdue.length} Maintenance Terlambat
        </div>
      </div>}

      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="h-4 w-4 text-cyan-500" />
            Kalender Maintenance
          </CardTitle>
          <Badge variant="glass" className="text-[10px]">{DEMO_MAINTENANCE.length} jadwal</Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          {sorted.map((m) => {
            const typeMeta = MAINTENANCE_TYPE_META[m.type];
            const statusMeta = MAINTENANCE_STATUS_META[m.status];
            const Icon = statusIcon[m.status] ?? Clock;
            return (
              <div key={m.id} className={cn("flex items-start gap-3 rounded-xl border border-white/10 p-3 transition-colors", m.status === "OVERDUE" && "border-red-400/30 bg-red-500/5")}>
                <div className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border", m.status === "COMPLETED" ? "border-emerald-400/30 bg-emerald-400/15" : m.status === "OVERDUE" ? "border-red-400/30 bg-red-400/15" : "border-white/20 bg-white/10")}>
                  <Icon className={cn("h-4 w-4", m.status === "COMPLETED" ? "text-emerald-400" : m.status === "OVERDUE" ? "text-red-400" : "text-slate-400")} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-slate-500">{m.assetNumber}</span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{m.assetName}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">{m.description}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                    <span>{m.branchName}</span>
                    <span>{formatDate(m.scheduledDate)}</span>
                    {m.technician && <span>Teknisi: {m.technician}</span>}
                    {m.cost > 0 && <span className="tabular-nums">{formatRupiah(m.cost)}</span>}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant={typeMeta.variant as "cyan" | "warning" | "success" | "glass"} className="px-1.5 py-0 text-[10px]">{typeMeta.label}</Badge>
                  <Badge variant={statusMeta.variant as "success" | "cyan" | "warning" | "danger" | "glass"} className="px-1.5 py-0 text-[10px]">{statusMeta.label}</Badge>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </motion.div>
  );
}
