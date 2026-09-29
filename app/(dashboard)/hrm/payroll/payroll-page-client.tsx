"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarClock, DollarSign, TrendingUp, Calculator, Settings, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PayrollPeriodConfig } from "@/components/hrm/payroll-period-config";
import { PayslipDialog } from "@/components/hrm/payroll-slip-dialog";
import { cn } from "@/lib/utils";


const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface PayrollRow {
  name: string; role: string; branch: string;
  basePay: number; commission: number; bonus: number; total: number; tier: string;
}

const PAYROLL: PayrollRow[] = [
  { name:"Rizky Pratama", role:"Barber", branch:"Sudirman", basePay:3500000, commission:2850000, bonus:500000, total:6850000, tier:"Tier 3 — 15%" },
  { name:"Fajar Nugroho", role:"Barber", branch:"Sudirman", basePay:3500000, commission:2200000, bonus:300000, total:6000000, tier:"Tier 2 — 12%" },
  { name:"Dimas Saputra", role:"Barber", branch:"Kemang", basePay:3500000, commission:1950000, bonus:200000, total:5650000, tier:"Tier 2 — 12%" },
  { name:"Bayu Anggara", role:"Barber", branch:"Dago", basePay:3000000, commission:2600000, bonus:400000, total:6000000, tier:"Tier 3 — 15%" },
  { name:"Agus Setiawan", role:"Barber", branch:"Seminyak", basePay:3500000, commission:1800000, bonus:250000, total:5550000, tier:"Tier 3 — 15%" },
  { name:"Sari Dewi", role:"Kasir", branch:"Sudirman", basePay:4000000, commission:0, bonus:200000, total:4200000, tier:"—" },
  { name:"Nina Kartika", role:"Kasir", branch:"Kemang", basePay:4000000, commission:0, bonus:150000, total:4150000, tier:"—" },
];

function fmtRp(n: number) { return `Rp ${n.toLocaleString("id-ID")}`; }
export function PayrollPageClient() {
  const [configOpen, setConfigOpen] = useState(false);
  const [slipTarget, setSlipTarget] = useState<PayrollRow | null>(null);
  const totalPayroll = PAYROLL.reduce((s, r) => s + r.total, 0);
  const totalCommission = PAYROLL.reduce((s, r) => s + r.commission, 0);
  const avgPay = Math.round(totalPayroll / PAYROLL.length);
  const now = new Date();
  const periodLabel = `${now.toLocaleString("id-ID", { month: "long" })} ${now.getFullYear()}`;
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      <motion.div variants={up} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <CalendarClock className="h-5 w-5 text-cyan-500" /> Payroll &amp; Komisi
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Perhitungan gaji, komisi progresif, dan bonus karyawan bulanan.</p>
        </div>
        <Button variant="glass" size="sm" onClick={() => setConfigOpen(true)} className="shrink-0">
          <Settings className="h-3 w-3" /> Konfigurasi Periode
        </Button>
      </motion.div>

      <motion.div variants={up} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        <Card className="glass-card"><CardContent className="p-3 sm:p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15"><DollarSign className="h-5 w-5 text-emerald-500" /></div>
          <div><p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Total Payroll</p><p className="text-base sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">{fmtRp(totalPayroll)}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-3 sm:p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/15"><TrendingUp className="h-5 w-5 text-cyan-500" /></div>
          <div><p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Total Komisi</p><p className="text-base sm:text-xl font-bold text-cyan-600 dark:text-cyan-400">{fmtRp(totalCommission)}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-3 sm:p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/15"><Calculator className="h-5 w-5 text-violet-500" /></div>
          <div><p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Rata-rata / Orang</p><p className="text-base sm:text-xl font-bold text-violet-600 dark:text-violet-400">{fmtRp(avgPay)}</p></div>
        </CardContent></Card>
      </motion.div>
      <motion.div variants={up}>
        <Card className="glass-card">
          <CardContent className="p-0">
            {/* Mobile: Stacked Cards */}
            <div className="flex flex-col gap-2.5 p-3 sm:hidden">
              {PAYROLL.map((r, i) => (
                <article key={i} className="space-y-2 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{r.name}</p>
                      <p className="text-[11px] text-slate-500">{r.role} · {r.branch}</p>
                    </div>
                    <Badge variant="glass" className="shrink-0 text-[10px]">{r.tier}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                    <div className="flex justify-between"><span className="text-slate-500">Gaji Pokok</span><span className="tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(r.basePay)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Komisi</span><span className="tabular-nums text-cyan-600 dark:text-cyan-400">{fmtRp(r.commission)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Bonus</span><span className="tabular-nums text-amber-600 dark:text-amber-400">{fmtRp(r.bonus)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Total</span><span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">{fmtRp(r.total)}</span></div>
                  </div>
                  <div className="flex justify-end">
                    <Button variant="ghost" size="sm" onClick={() => setSlipTarget(r)} className="h-7 px-2 text-[10px]">
                      <Printer className="h-3 w-3 mr-1" /> Cetak Slip
                    </Button>
                  </div>
                </article>
              ))}
            </div>
            {/* Desktop: Data Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="py-2 px-3">Karyawan</th><th className="py-2 px-3 hidden md:table-cell">Cabang</th><th className="py-2 px-3 text-right">Gaji Pokok</th><th className="py-2 px-3 text-right">Komisi</th><th className="py-2 px-3 text-right">Bonus</th><th className="py-2 px-3 text-right">Total</th><th className="py-2 px-3 hidden lg:table-cell">Tier</th><th className="py-2 px-3 text-right">Slip</th>
                </tr></thead>
                <tbody>{PAYROLL.map((r, i) => (
                  <tr key={i} className={cn("border-b border-white/5 hover:bg-white/5 transition-colors", i % 2 === 0 && "bg-white/[0.02]")}>
                    <td className="py-2 px-3"><p className="font-semibold text-slate-900 dark:text-white">{r.name}</p><p className="text-[11px] text-slate-500">{r.role}</p></td>
                    <td className="py-2 px-3 hidden md:table-cell text-slate-600 dark:text-slate-400">{r.branch}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(r.basePay)}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-cyan-600 dark:text-cyan-400">{fmtRp(r.commission)}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-amber-600 dark:text-amber-400">{fmtRp(r.bonus)}</td>
                    <td className="py-2 px-3 text-right font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{fmtRp(r.total)}</td>
                    <td className="py-2 px-3 hidden lg:table-cell"><Badge variant="glass" className="text-[10px]">{r.tier}</Badge></td>
                    <td className="py-2 px-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSlipTarget(r)} className="h-7 px-2 text-[10px]">
                        <Printer className="h-3 w-3 mr-1" /> Slip
                      </Button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <PayrollPeriodConfig open={configOpen} onOpenChange={setConfigOpen} />
      <PayslipDialog
        open={!!slipTarget}
        onOpenChange={(o) => { if (!o) setSlipTarget(null); }}
        employee={slipTarget}
        period={periodLabel}
      />
    </motion.div>
  );
}