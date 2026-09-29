"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatRupiah } from "@/lib/utils";
import { DEMO_PL, DEMO_BALANCE_SHEET, DEMO_CASH_FLOW, DEMO_OPEX } from "@/lib/finance/demo-reports";

type RT = "PL" | "BS" | "CF" | "OX";
const tabs: { id: RT; label: string }[] = [
  { id: "PL", label: "Laba Rugi" },
  { id: "BS", label: "Neraca" },
  { id: "CF", label: "Arus Kas" },
  { id: "OX", label: "Beban OpEx" },
];
const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

function SH({ t, n }: { t: string; n: number }) {
  return <div className="flex items-center justify-between border-b border-white/10 pb-1 pt-3 first:pt-0">
    <span className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">{t}</span>
    <span className="text-xs font-semibold tabular-nums text-slate-900 dark:text-white">{formatRupiah(n)}</span>
  </div>;
}
function RR({ c, n, a }: { c: string; n: string; a: number }) {
  return <div className="flex items-center gap-2 py-1 text-[11px]">
    <span className="w-16 shrink-0 font-mono text-slate-500">{c}</span>
    <span className="flex-1 truncate text-slate-700 dark:text-slate-300">{n}</span>
    <span className={cn("tabular-nums", a >= 0 ? "text-slate-900 dark:text-white" : "text-red-500 dark:text-red-400")}>{formatRupiah(a)}</span>
  </div>;
}
function SR({ l, n, hl }: { l: string; n: number; hl?: boolean }) {
  return <div className={cn("flex items-center justify-between border-t border-white/10 py-1.5 text-xs font-semibold", hl ? "text-cyan-600 dark:text-cyan-400" : "text-slate-900 dark:text-white")}>
    <span>{l}</span><span className="tabular-nums">{formatRupiah(n)}</span>
  </div>;
}

function PLView() {
  const r = DEMO_PL;
  return <div className="space-y-1">
    <Badge variant="glass" className="mb-2 text-[10px]">{r.period}</Badge>
    <SH t={r.revenue.title} n={r.revenue.subtotal} />
    {r.revenue.lines.map((l) => <RR key={l.accountCode} c={l.accountCode} n={l.accountName} a={l.amount} />)}
    <SH t={r.cogs.title} n={r.cogs.subtotal} />
    {r.cogs.lines.map((l) => <RR key={l.accountCode} c={l.accountCode} n={l.accountName} a={-l.amount} />)}
    <SR l="Laba Kotor" n={r.grossProfit} />
    <div className="flex items-center gap-2 py-1 text-[11px] text-slate-500">
      <span>Margin</span>
      <Badge variant="success" className="px-1.5 py-0 text-[10px]">{r.grossMargin}%</Badge>
    </div>
    <SH t={r.opex.title} n={r.opex.subtotal} />
    {r.opex.lines.map((l) => <RR key={l.accountCode} c={l.accountCode} n={l.accountName} a={-l.amount} />)}
    <SR l="Laba Bersih" n={r.netProfit} hl />
    <div className="flex items-center gap-2 py-1 text-[11px] text-slate-500">
      <span>Net Margin</span>
      <Badge variant="success" className="px-1.5 py-0 text-[10px]">{r.netMargin}%</Badge>
    </div>
  </div>;
}

function BSView() {
  const r = DEMO_BALANCE_SHEET;
  return <div className="space-y-1">
    <Badge variant="glass" className="mb-2 text-[10px]">per {r.asOf}</Badge>
    {r.assets.map((s) => <div key={s.title}><SH t={s.title} n={s.subtotal} />{s.items.map((i) => <RR key={i.accountCode} c={i.accountCode} n={i.accountName} a={i.amount} />)}</div>)}
    <SR l="Total Aset" n={r.totalAssets} hl />
    {r.liabilities.map((s) => <div key={s.title}><SH t={s.title} n={s.subtotal} />{s.items.map((i) => <RR key={i.accountCode} c={i.accountCode} n={i.accountName} a={i.amount} />)}</div>)}
    <SR l="Total Kewajiban" n={r.totalLiabilities} />
    {r.equity.map((s) => <div key={s.title}><SH t={s.title} n={s.subtotal} />{s.items.map((i) => <RR key={i.accountCode} c={i.accountCode} n={i.accountName} a={i.amount} />)}</div>)}
    <SR l="Total Ekuitas" n={r.totalEquity} />
    {r.isBalanced && <Badge variant="success" className="mt-2 text-[10px]">Seimbang</Badge>}
  </div>;
}

function CFView() {
  const r = DEMO_CASH_FLOW;
  return <div className="space-y-1">
    <Badge variant="glass" className="mb-2 text-[10px]">{r.period}</Badge>
    {[r.operating, r.investing, r.financing].map((s) => <div key={s.title}>
      <SH t={s.title} n={s.subtotal} />
      {s.lines.map((l, i) => <div key={i} className="flex items-center gap-2 py-1 text-[11px]">
        <span className="flex-1 truncate text-slate-700 dark:text-slate-300">{l.label}</span>
        <span className={cn("tabular-nums", l.amount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500 dark:text-red-400")}>{formatRupiah(l.amount)}</span>
      </div>)}
    </div>)}
    <SR l="Arus Kas Bersih" n={r.netCashFlow} hl />
    <div className="flex justify-between py-1 text-[11px] text-slate-500"><span>Saldo Awal</span><span className="tabular-nums">{formatRupiah(r.beginningBalance)}</span></div>
    <div className="flex justify-between py-1 text-[11px]"><span>Saldo Akhir</span><span className="tabular-nums font-semibold text-slate-900 dark:text-white">{formatRupiah(r.endingBalance)}</span></div>
  </div>;
}

function OpExView() {
  const r = DEMO_OPEX;
  return <div className="space-y-1">
    <Badge variant="glass" className="mb-2 text-[10px]">{r.period}</Badge>
    <div className="flex items-center gap-2 text-[10px] text-slate-500 pb-1">
      <span className="w-16 shrink-0">Kode</span><span className="flex-1">Nama</span>
      <span className="w-20 text-right">Aktual</span><span className="w-20 text-right">Anggaran</span><span className="w-16 text-right">Var%</span>
    </div>
    {r.lines.map((l) => <div key={l.accountCode} className="flex items-center gap-2 py-1.5 text-[11px]">
      <span className="w-16 shrink-0 font-mono text-slate-500">{l.accountCode}</span>
      <span className="flex-1 truncate text-slate-700 dark:text-slate-300">{l.accountName}</span>
      <span className="w-20 text-right tabular-nums text-slate-900 dark:text-white">{formatRupiah(l.amount)}</span>
      <span className="w-20 text-right tabular-nums text-slate-500">{formatRupiah(l.budget)}</span>
      <span className={cn("w-16 text-right tabular-nums", l.variance >= 0 ? "text-emerald-500" : "text-red-500")}>{l.variancePercent > 0 ? "+" : ""}{l.variancePercent}%</span>
    </div>)}
    <div className="flex items-center justify-between border-t border-white/10 pt-2 text-xs font-semibold text-slate-900 dark:text-white">
      <span>Total</span>
      <div className="flex gap-4"><span className="tabular-nums">{formatRupiah(r.totalActual)}</span><span className="tabular-nums text-slate-500">{formatRupiah(r.totalBudget)}</span></div>
    </div>
  </div>;
}

export function ReportsPanel() {
  const [tab, setTab] = useState<RT>("PL");
  return <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
    <Card className="glass-card">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={cn("rounded-xl px-3 py-1.5 text-xs font-semibold transition-all", tab === t.id ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30" : "text-slate-500 hover:bg-white/10 dark:hover:bg-white/5")}>{t.label}</button>)}
        </div>
      </CardHeader>
      <CardContent>
        {tab === "PL" && <PLView />}
        {tab === "BS" && <BSView />}
        {tab === "CF" && <CFView />}
        {tab === "OX" && <OpExView />}
      </CardContent>
    </Card>
  </motion.div>;
}
