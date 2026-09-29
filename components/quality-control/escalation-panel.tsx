"use client";

import { motion, type Variants } from "framer-motion";
import { AlertTriangle, Clock, CheckCircle2, UserCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_ESCALATIONS } from "@/lib/quality-control/demo";
import { SEVERITY_META } from "@/lib/quality-control/rules";
import { formatDate } from "@/lib/utils";
import type { EscalationStatus } from "@/lib/quality-control/types";
import { cn } from "@/lib/utils";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };
const OPEN_STATUSES: string[] = ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"];

export function EscalationPanel() {
  const openCount = DEMO_ESCALATIONS.filter((e) => OPEN_STATUSES.includes(e.status as EscalationStatus)).length;

  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Escalation Alerts
            {openCount > 0 && <Badge variant="danger" className="ml-2 text-[10px]">{openCount} aktif</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Rating pelanggan di bawah 3 bintang secara otomatis memicu escalation alert ke Branch Manager. Alert ini harus ditindaklanjuti dalam 24 jam.
          </p>
          {DEMO_ESCALATIONS.map((esc) => (
            <EscalationCard key={esc.id} alert={esc} />
          ))}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function EscalationCard({ alert }: { alert: typeof DEMO_ESCALATIONS[number] }) {
  const sevMeta = SEVERITY_META[alert.severity];
  const isOpen = OPEN_STATUSES.includes(alert.status as string);

  return (
    <div className={cn("rounded-xl border p-3", isOpen ? "border-amber-400/20 bg-amber-400/5" : "border-emerald-400/20 bg-emerald-400/5")}>
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant={sevMeta.variant as "success" | "cyan" | "warning" | "danger" | "glass"} className="px-1.5 py-0 text-[10px]">{sevMeta.label}</Badge>
            <Badge variant={isOpen ? "warning" : "success"} className="px-1.5 py-0 text-[10px]">{alert.status}</Badge>
          </div>
          <h4 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{alert.customerName} → {alert.barberName}</h4>
          <div className="text-[10px] text-slate-500">{alert.branchName}</div>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <span key={s} className={cn("h-3 w-3", s <= alert.rating ? "text-amber-400" : "text-slate-300 dark:text-slate-600")}>★</span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 rounded-lg bg-white/5 p-2 text-[11px] text-slate-700 dark:text-slate-300">
        &ldquo;{alert.complaint}&rdquo;
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatDate(alert.createdAt)}</span>
        <span className="flex items-center gap-1"><UserCheck className="h-3 w-3" />{alert.branchManagerName}</span>
        {alert.acknowledgedAt && <span className="flex items-center gap-1 text-cyan-500"><CheckCircle2 className="h-3 w-3" />Diakui {formatDate(alert.acknowledgedAt)}</span>}
      </div>
    </div>
  );
}
