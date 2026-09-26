"use client";

import { motion, type Variants } from "framer-motion";
import { Timer, Zap, Calendar, Tag, CheckCircle2, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_HAPPY_HOUR_PROMOS } from "@/lib/crm/demo";
import { isHappyHourActive } from "@/lib/crm/rules";
import { cn } from "@/lib/utils";
import type { DayOfWeek, HappyHourPromo } from "@/lib/crm/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const DAY_LABELS: Record<DayOfWeek, string> = { MON: "Senin", TUE: "Selasa", WED: "Rabu", THU: "Kamis", FRI: "Jumat", SAT: "Sabtu", SUN: "Minggu" };

export function PromoPanel() {
  const now = new Date();

  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-4">
      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Timer className="h-4 w-4 text-amber-500" />
            Happy Hour Promo Engine
          </CardTitle>
          <Badge variant="glass" className="text-[10px]">{DEMO_HAPPY_HOUR_PROMOS.filter((p) => p.isActive).length} promo aktif</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Diskon otomatis diterapkan di POS saat pelanggan datang pada jam/hari yang ditentukan. Berikut status promo saat ini:
          </p>
          {DEMO_HAPPY_HOUR_PROMOS.map((promo) => (
            <PromoCard key={promo.id} promo={promo} now={now} />
          ))}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function PromoCard({ promo, now }: { promo: HappyHourPromo; now: Date }) {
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
      <div className="mt-1 text-[10px] text-slate-400">Digunakan {promo.usageCount} kali</div>
    </div>
  );
}
