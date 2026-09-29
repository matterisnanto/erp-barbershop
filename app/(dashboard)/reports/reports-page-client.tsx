"use client";

import { useMemo, useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  BarChart3, CalendarDays, Crown, DollarSign, Filter,
  ShoppingCart, TrendingUp, Clock3, Flame, Store,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatRupiah } from "@/lib/utils";
import {
  BI_KPIS, PEAK_HOURS, BARBER_LEADERS,
  DAILY_REVENUE, WEEKLY_REVENUE, BRANCH_REVENUES,
} from "@/lib/bi-demo-data";

const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const itemUp: Variants = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

type DateRange = "today" | "7d" | "month" | "custom";
type ChartView = "daily" | "weekly" | "monthly";

const RANGE_LABELS: Record<DateRange, string> = {
  today: "Hari Ini", "7d": "7 Hari Terakhir", month: "Bulan Ini", custom: "Custom",
};

const MONTHLY_REVENUE = [
  { month: "Mei", revenue: 345200000 },
  { month: "Jun", revenue: 378500000 },
  { month: "Jul", revenue: 396800000 },
  { month: "Agu", revenue: 428100000 },
  { month: "Sep", revenue: 482900000 },
];

const fmtShort = (v: number) =>
  v >= 1e9 ? `${(v/1e9).toFixed(1)}M` : v >= 1e6 ? `${(v/1e6).toFixed(1)}jt` : `${(v/1e3).toFixed(0)}rb`;

interface TTProps { active?: boolean; payload?: Array<{value:number;dataKey:string}>; label?: string }
function ChartTooltip({ active, payload, label }: TTProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card border border-white/20 px-3 py-2 text-xs shadow-xl backdrop-blur-md dark:border-white/10">
      <p className="mb-1 font-semibold text-slate-900 dark:text-white">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-slate-700 dark:text-slate-200">
          {p.dataKey === "revenue" ? formatRupiah(p.value) : p.value.toLocaleString("id-ID")}
        </p>
      ))}
    </div>
  );
}

function heatColor(l: number): string {
  if (l >= 90) return "bg-red-500/90 text-white";
  if (l >= 75) return "bg-orange-500/80 text-white";
  if (l >= 55) return "bg-amber-400/70 text-amber-950";
  if (l >= 35) return "bg-emerald-400/60 text-emerald-950";
  return "bg-white/20 text-slate-700 dark:text-slate-300";
}

export function ReportsPageClient() {
  const [dateRange, setDateRange] = useState<DateRange>("month");
  const [chartView, setChartView] = useState<ChartView>("daily");

  const revenueData = useMemo(() => {
    switch (chartView) {
      case "daily": return DAILY_REVENUE.map(d => ({ name: d.label, revenue: d.revenue, transactions: d.transactions }));
      case "weekly": return WEEKLY_REVENUE.map(w => ({ name: w.label, revenue: w.revenue, transactions: 0 }));
      case "monthly": return MONTHLY_REVENUE.map(m => ({ name: m.month, revenue: m.revenue, transactions: 0 }));
    }
  }, [chartView]);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      {/* Header */}
      <motion.div variants={itemUp} className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <BarChart3 className="h-5 w-5 text-cyan-500" /> Executive Report
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">Laporan bisnis konsolidasi seluruh cabang BarberX.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="glass" className="gap-1.5"><CalendarDays className="h-3 w-3" /> {RANGE_LABELS[dateRange]}</Badge>
        </div>
      </motion.div>

      {/* Date Range Filter */}
      <motion.div variants={itemUp} className="flex flex-wrap gap-2">
        {(["today","7d","month","custom"] as DateRange[]).map(r => (
          <button key={r} onClick={() => setDateRange(r)}
            className={cn("rounded-xl border px-4 py-2 text-xs font-medium transition-all",
              dateRange === r
                ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                : "border-white/20 bg-white/10 text-slate-600 hover:bg-white/20 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5",
            )}>
            <Filter className="inline h-3 w-3 mr-1.5" />{RANGE_LABELS[r]}
          </button>
        ))}
      </motion.div>

      {/* KPI Cards */}
      <motion.div variants={itemUp} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {BI_KPIS.map(kpi => {
          const Icon = kpi.id === "revenue" ? DollarSign : kpi.id === "gross-margin" ? TrendingUp : kpi.id === "aov" ? ShoppingCart : BarChart3;
          return (
            <Card key={kpi.id} className="glass-card">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 dark:bg-white/5">
                  <Icon className="h-5 w-5 text-slate-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{kpi.label}</p>
                  <p className={cn("text-xl font-bold", kpi.color)}>{kpi.value}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Badge variant={kpi.trend === "up" ? "success" : "danger"} className="text-[10px] px-1.5 py-0">
                      {kpi.delta}
                    </Badge>
                    <span className="text-[10px] text-slate-500 dark:text-slate-500 truncate">{kpi.hint}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>

      {/* Revenue Trend Chart */}
      <motion.div variants={itemUp}>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <TrendingUp className="h-4 w-4 text-cyan-500" /> Tren Pendapatan
            </CardTitle>
            <div className="flex gap-1">
              {(["daily","weekly","monthly"] as ChartView[]).map(v => (
                <button key={v} onClick={() => setChartView(v)}
                  className={cn("rounded-lg px-3 py-1 text-[11px] font-medium transition-all",
                    chartView === v
                      ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                      : "text-slate-500 hover:bg-white/10 dark:text-slate-400",
                  )}>
                  {v === "daily" ? "Harian" : v === "weekly" ? "Mingguan" : "Bulanan"}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={fmtShort} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="revenue" stroke="#22d3ee" strokeWidth={2} fill="url(#gradRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Branch Comparison + Barber Leaderboard */}
      <motion.div variants={itemUp} className="grid gap-4 lg:grid-cols-2">
        {/* Branch Comparison */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Store className="h-4 w-4 text-violet-500" /> Perbandingan Cabang
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={BRANCH_REVENUES} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" horizontal={false} />
                  <XAxis type="number" tickFormatter={fmtShort} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="shortName" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={70} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="revenue" radius={[0, 6, 6, 0]} barSize={20}>
                    {BRANCH_REVENUES.map((_, i) => (
                      <Cell key={i} fill={["#22d3ee","#a78bfa","#f59e0b","#34d399"][i]} fillOpacity={0.85} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Barber Leaderboard */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Crown className="h-4 w-4 text-amber-500" /> Leaderboard Barber
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {BARBER_LEADERS.map((b, i) => (
              <div key={b.name} className="flex items-center gap-3">
                <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold text-white",
                  i === 0 ? "bg-amber-500" : i === 1 ? "bg-slate-400" : i === 2 ? "bg-amber-700" : "bg-white/10 dark:bg-white/5",
                )}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{b.name}</p>
                  <p className="text-[11px] text-slate-500">{b.branch} · {b.totalJobs} potong</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatRupiah(b.revenue)}</p>
                  <p className="text-[11px] text-amber-500">★ {b.rating}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.div>

      {/* Peak Hours Heatmap */}
      <motion.div variants={itemUp}>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Clock3 className="h-4 w-4 text-orange-500" /> Jam Sibuk (Peak Hours)
            </CardTitle>
            <Badge variant="glass" className="gap-1 text-[10px]"><Flame className="h-3 w-3 text-orange-500" /> Heatmap</Badge>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {PEAK_HOURS.map(h => (
                <div key={h.hour} className="flex flex-col items-center gap-1.5 shrink-0">
                  <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl text-[11px] font-bold transition-all", heatColor(h.load))}>
                    {h.load}%
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">{h.hour}:00</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-4 text-[10px] text-slate-500">
              <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded bg-emerald-400/60" /> Sepi</span>
              <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded bg-amber-400/70" /> Sedang</span>
              <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded bg-orange-500/80" /> Ramai</span>
              <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded bg-red-500/90" /> Puncak</span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Branch Performance */}
      <motion.div variants={itemUp}>
        <Card className="glass-card">
          <CardContent className="p-0">
            {/* Mobile: Stacked Cards */}
            <div className="flex flex-col gap-2.5 p-3 sm:hidden">
              {BRANCH_REVENUES.map(br => {
                const totalRev = BRANCH_REVENUES.reduce((s, x) => s + x.revenue, 0);
                const share = ((br.revenue / totalRev) * 100).toFixed(1);
                return (
                  <article key={br.shortName} className="space-y-2 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{br.branch}</p>
                      <span className="shrink-0 text-xs tabular-nums text-slate-600 dark:text-slate-400">{share}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10 dark:bg-white/5">
                        <div className="h-full rounded-full bg-cyan-500/70" style={{ width: `${share}%` }} />
                      </div>
                      <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{formatRupiah(br.revenue)}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 text-[11px]">
                      <div className="flex justify-between"><span className="text-slate-500">Transaksi</span><span className="tabular-nums text-slate-700 dark:text-slate-300">{br.transactions.toLocaleString("id-ID")}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">AOV</span><span className="tabular-nums text-cyan-600 dark:text-cyan-400">{formatRupiah(br.aov)}</span></div>
                    </div>
                  </article>
                );
              })}
            </div>
            {/* Desktop: Data Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="py-2 px-3">Cabang</th><th className="py-2 px-3 text-right">Revenue</th><th className="py-2 px-3 text-right hidden md:table-cell">Transaksi</th><th className="py-2 px-3 text-right hidden md:table-cell">AOV</th><th className="py-2 px-3 text-right">Revenue Share</th>
                </tr></thead>
                <tbody>{BRANCH_REVENUES.map(br => {
                  const totalRev = BRANCH_REVENUES.reduce((s, x) => s + x.revenue, 0);
                  const share = ((br.revenue / totalRev) * 100).toFixed(1);
                  return (
                    <tr key={br.shortName} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{br.branch}</td>
                      <td className="py-2 px-3 text-right font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{formatRupiah(br.revenue)}</td>
                      <td className="py-2 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300 hidden md:table-cell">{br.transactions.toLocaleString("id-ID")}</td>
                      <td className="py-2 px-3 text-right tabular-nums text-cyan-600 dark:text-cyan-400 hidden md:table-cell">{formatRupiah(br.aov)}</td>
                      <td className="py-2 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-white/10 dark:bg-white/5">
                            <div className="h-full rounded-full bg-cyan-500/70" style={{ width: `${share}%` }} />
                          </div>
                          <span className="text-xs tabular-nums text-slate-600 dark:text-slate-400">{share}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
