"use client";

import { motion } from "framer-motion";
import { CalendarClock, DollarSign, TrendingUp, Calculator } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";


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
  const totalPayroll = PAYROLL.reduce((s, r) => s + r.total, 0);
  const totalCommission = PAYROLL.reduce((s, r) => s + r.commission, 0);
  const avgPay = Math.round(totalPayroll / PAYROLL.length);
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={up} className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          <CalendarClock className="h-5 w-5 text-cyan-500" /> Payroll &amp; Komisi
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Perhitungan gaji, komisi progresif, dan bonus karyawan bulanan.</p>
      </motion.div>

      <motion.div variants={up} className="grid gap-3 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15"><DollarSign className="h-5 w-5 text-emerald-500" /></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Total Payroll</p><p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{fmtRp(totalPayroll)}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/15"><TrendingUp className="h-5 w-5 text-cyan-500" /></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Total Komisi</p><p className="text-xl font-bold text-cyan-600 dark:text-cyan-400">{fmtRp(totalCommission)}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/15"><Calculator className="h-5 w-5 text-violet-500" /></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata / Orang</p><p className="text-xl font-bold text-violet-600 dark:text-violet-400">{fmtRp(avgPay)}</p></div>
        </CardContent></Card>
      </motion.div>
      <motion.div variants={up}>
        <Card className="glass-card">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="p-4">Karyawan</th><th className="p-4">Cabang</th><th className="p-4 text-right">Gaji Pokok</th><th className="p-4 text-right">Komisi</th><th className="p-4 text-right">Bonus</th><th className="p-4 text-right">Total</th><th className="p-4">Tier</th>
                </tr></thead>
                <tbody>{PAYROLL.map((r, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-4"><p className="font-semibold text-slate-900 dark:text-white">{r.name}</p><p className="text-[11px] text-slate-500">{r.role}</p></td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{r.branch}</td>
                    <td className="p-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(r.basePay)}</td>
                    <td className="p-4 text-right tabular-nums text-cyan-600 dark:text-cyan-400">{fmtRp(r.commission)}</td>
                    <td className="p-4 text-right tabular-nums text-amber-600 dark:text-amber-400">{fmtRp(r.bonus)}</td>
                    <td className="p-4 text-right font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{fmtRp(r.total)}</td>
                    <td className="p-4"><Badge variant="glass" className="text-[10px]">{r.tier}</Badge></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}