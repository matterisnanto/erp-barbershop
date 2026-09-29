"use client";

import { useMemo, useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  BarChart3, CalendarDays, DollarSign, Download, FileSpreadsheet,
  Scissors, Sparkles, Store, TrendingUp,
  Award, Percent, PieChart as PieIcon, Star,
} from "lucide-react";
import {
  AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";
import { cn, formatRupiah } from "@/lib/utils";
import {
  PEAK_HOURS, BARBER_LEADERS,
  DAILY_REVENUE, WEEKLY_REVENUE,
  BRANCH_LEADERBOARD_DETAILS,
  CATEGORY_CONTRIBUTION,
} from "@/lib/bi-demo-data";

const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const itemUp: Variants = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

type DateRange = "today" | "7d" | "month" | "ytd" | "custom";
type BranchFilter = "all" | "sudirman" | "kemang" | "dago" | "seminyak";
type ChartView = "daily" | "weekly" | "monthly";

const MONTHLY_REVENUE = [
  { month: "Mei", revenue: 345200000, profit: 131500000 },
  { month: "Jun", revenue: 378500000, profit: 144200000 },
  { month: "Jul", revenue: 396800000, profit: 151200000 },
  { month: "Agu", revenue: 428100000, profit: 163500000 },
  { month: "Sep", revenue: 482900000, profit: 184200000 },
];

const fmtShort = (v: number) =>
  v >= 1e9 ? `${(v / 1e9).toFixed(1)}M` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}jt` : `${(v / 1e3).toFixed(0)}rb`;

interface TTProps { active?: boolean; payload?: Array<{ value: number; dataKey: string; name?: string; color?: string }>; label?: string }
function CustomChartTooltip({ active, payload, label }: TTProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/20 bg-slate-900/90 p-2.5 shadow-xl backdrop-blur-md text-xs dark:border-white/10 text-white">
      <p className="mb-1 font-semibold text-slate-200">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color || "#06b6d4" }} />
          <span className="text-slate-300">{p.name || p.dataKey}:</span>
          <span className="font-bold tabular-nums">
            {typeof p.value === "number" && (p.dataKey === "revenue" || p.dataKey === "profit" || p.dataKey === "value")
              ? formatRupiah(p.value)
              : p.value}
          </span>
        </div>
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
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState<DateRange>("month");
  const [selectedBranch, setSelectedBranch] = useState<BranchFilter>("all");
  const [chartView, setChartView] = useState<ChartView>("daily");

  const handleExport = (type: "pdf" | "excel") => {
    toast(
      type === "pdf"
        ? `Ekspor PDF Briefing (${dateRange}) berhasil di-generate.`
        : `Ekspor Excel Consolidation (${dateRange}) berhasil di-generate.`,
      "success"
    );
  };

  const revenueData = useMemo(() => {
    switch (chartView) {
      case "daily":
        return DAILY_REVENUE.map((d) => ({
          name: d.label,
          revenue: d.revenue,
          profit: Math.round(d.revenue * 0.381),
          transactions: d.transactions,
        }));
      case "weekly":
        return WEEKLY_REVENUE.map((w) => ({
          name: w.label,
          revenue: w.revenue,
          profit: Math.round(w.revenue * 0.381),
          transactions: 0,
        }));
      case "monthly":
        return MONTHLY_REVENUE.map((m) => ({
          name: m.month,
          revenue: m.revenue,
          profit: m.profit,
          transactions: 0,
        }));
    }
  }, [chartView]);

  const filteredBranches = useMemo(() => {
    if (selectedBranch === "all") return BRANCH_LEADERBOARD_DETAILS;
    return BRANCH_LEADERBOARD_DETAILS.filter((b) => b.shortName.toLowerCase() === selectedBranch);
  }, [selectedBranch]);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      {/* 1. Optimasi Header & Filter Eksekutif Khusus Mobile */}
      <motion.div variants={itemUp} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <Sparkles className="h-5 w-5 text-cyan-500" />
            Executive Report & BI Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Laporan bisnis konsolidasi seluruh cabang BarberX
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="glass" size="sm" onClick={() => handleExport("pdf")} className="w-full sm:w-auto shrink-0">
            <Download className="h-3.5 w-3.5" />
            <span className="text-xs">Eksport PDF Briefing</span>
          </Button>
          <Button variant="glass" size="sm" onClick={() => handleExport("excel")} className="w-full sm:w-auto shrink-0">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span className="text-xs">Excel Consolidation</span>
          </Button>
        </div>
      </motion.div>

      {/* Filter Periode & Konsolidasi Cabang */}
      <motion.div variants={itemUp} className="w-full flex flex-col sm:flex-row gap-2">
        <div className="flex flex-1 items-center gap-1.5 overflow-x-auto rounded-xl border border-white/20 bg-white/5 p-1 backdrop-blur-md dark:border-white/10">
          {(
            [
              { id: "today", label: "Hari Ini" },
              { id: "7d", label: "Minggu Ini" },
              { id: "month", label: "Bulan Ini" },
              { id: "ytd", label: "YTD" },
              { id: "custom", label: "Custom" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setDateRange(t.id)}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                dateRange === t.id
                  ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30"
                  : "text-slate-600 hover:bg-white/10 dark:text-slate-300"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64 shrink-0">
          <Select value={selectedBranch} onChange={(e) => setSelectedBranch(e.target.value as BranchFilter)}>
            <option value="all">Semua Cabang (Konsolidasi)</option>
            <option value="sudirman">BarberX Flagship Sudirman</option>
            <option value="kemang">BarberX Kemang Village</option>
            <option value="dago">BarberX Dago Heritage</option>
            <option value="seminyak">BarberX Seminyak Sunset</option>
          </Select>
        </div>
      </motion.div>

      {/* 2. Ringkasan KPI Finansial Utama (2-Kolom di HP) */}
      <motion.div variants={itemUp} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
        {/* KPI 1: Revenue */}
        <Card className="glass-card overflow-hidden">
          <CardContent className="p-3 sm:p-5 space-y-1 sm:space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Total Omset / Revenue</p>
              <div className="rounded-lg bg-emerald-500/10 p-1 text-emerald-600 dark:text-emerald-400">
                <DollarSign className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="text-sm sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Rp 482.900.000
            </p>
            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              <TrendingUp className="h-3 w-3" />
              <span>+12,4% vs bulan lalu</span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 2: Net Profit */}
        <Card className="glass-card overflow-hidden">
          <CardContent className="p-3 sm:p-5 space-y-1 sm:space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Laba Bersih / Net Profit</p>
              <div className="rounded-lg bg-cyan-500/10 p-1 text-cyan-600 dark:text-cyan-400">
                <Percent className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="text-sm sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Rp 184.200.000
            </p>
            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-cyan-600 dark:text-cyan-400 font-semibold">
              <span>Margin 38,1%</span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 3: Transactions & AOV */}
        <Card className="glass-card overflow-hidden">
          <CardContent className="p-3 sm:p-5 space-y-1 sm:space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Total Transaksi</p>
              <div className="rounded-lg bg-violet-500/10 p-1 text-violet-600 dark:text-violet-400">
                <BarChart3 className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="text-sm sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              5.004 <span className="text-[10px] sm:text-xs font-normal text-slate-500">tx</span>
            </p>
            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-violet-600 dark:text-violet-400 font-semibold truncate">
              <span>Avg Ticket Size: Rp 96.500</span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: EBITDA / Cost Ratio */}
        <Card className="glass-card overflow-hidden">
          <CardContent className="p-3 sm:p-5 space-y-1 sm:space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">EBITDA / Cost Ratio</p>
              <div className="rounded-lg bg-amber-500/10 p-1 text-amber-600 dark:text-amber-400">
                <Award className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="text-sm sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              28,4% <span className="text-[10px] sm:text-xs font-normal text-slate-500">EBITDA</span>
            </p>
            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-amber-600 dark:text-amber-400 font-semibold truncate">
              <span>Cost Ratio: 61,9%</span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 3. Optimasi Grafik Analytics & Visualisasi Data di HP */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        {/* Grafik Tren Pendapatan & Profitabilitas */}
        <Card className="glass-card lg:col-span-2">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm sm:text-base font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-cyan-500" />
              Grafik Tren Pendapatan & Profitabilitas
            </CardTitle>
            <div className="flex items-center gap-1 self-start sm:self-auto rounded-lg bg-white/10 p-0.5 border border-white/20 dark:border-white/10">
              {(
                [
                  { id: "daily", label: "Harian" },
                  { id: "weekly", label: "Mingguan" },
                  { id: "monthly", label: "Bulanan" },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  onClick={() => setChartView(v.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all",
                    chartView === v.id
                      ? "bg-cyan-500 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="w-full h-[220px] sm:h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={fmtShort} tick={{ fontSize: 10, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Area type="monotone" dataKey="revenue" name="Omset Revenue" stroke="#06b6d4" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                  <Area type="monotone" dataKey="profit" name="Laba Bersih" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-[11px] text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" />
                <span>Total Omset (Revenue)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span>Estimasi Laba Bersih</span>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* Grafik Pie/Donut (Kontribusi Cabang & Kategori Produk vs Layanan) */}
        <Card className="glass-card flex flex-col justify-between">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm sm:text-base font-semibold flex items-center gap-2">
              <PieIcon className="h-4 w-4 text-purple-500" />
              Komposisi Layanan vs Produk
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="w-full h-[180px] sm:h-[200px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={CATEGORY_CONTRIBUTION}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {CATEGORY_CONTRIBUTION.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Legenda di bawah grafik pada layar HP */}
            <div className="flex flex-col sm:flex-row items-center justify-around gap-2 pt-1 border-t border-white/10 text-xs">
              {CATEGORY_CONTRIBUTION.map((cat) => (
                <div key={cat.name} className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[110px]">{cat.name}</span>
                  </div>
                  <span className="font-bold text-[11px] text-slate-900 dark:text-white tabular-nums">{cat.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4. Tabel Perbandingan Cabang Menjadi Stacked Leaderboard Cards di Seluler */}
      <motion.div variants={itemUp} className="space-y-3">
        <Card className="glass-card">
          <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                <Store className="h-5 w-5 text-cyan-500" />
                Matriks Perbandingan Performa Cabang
              </CardTitle>
              <p className="text-xs text-slate-500">Konsolidasi target, omset, margin profit, dan kepuasan pelanggan</p>
            </div>
            <Badge variant="cyan" className="self-start sm:self-auto shrink-0">
              {filteredBranches.length} Cabang Terpantau
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {/* Tampilan Mobile (sm:hidden): Stacked Leaderboard Cards */}
            <div className="flex flex-col gap-2.5 sm:hidden">
              {filteredBranches.map((br) => (
                <article
                  key={br.shortName}
                  className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-2.5 backdrop-blur-sm"
                >
                  {/* Baris Atas: Nama Cabang, Badge Peringkat (misal: #1 Top Revenue), dan Status Operasional */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-[11px] font-bold text-cyan-600 dark:text-cyan-300">
                        #{br.rank}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {br.branch}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge variant="glass" className="px-1.5 py-0 text-[9px] font-medium border-cyan-400/30 text-cyan-600 dark:text-cyan-300">
                        {br.badge}
                      </Badge>
                      <Badge variant="success" className="px-1.5 py-0 text-[9px]">
                        {br.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Baris Tengah: Total Pendapatan (Rp), Target vs Realisasi (%), dan Profit Margin */}
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-white/[0.03] p-2 text-center border border-white/5">
                    <div>
                      <div className="text-[10px] text-slate-500">Total Omset</div>
                      <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatRupiah(br.revenue)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Target vs Real</div>
                      <div className="text-xs font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
                        {br.targetAchievement}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Profit Margin</div>
                      <div className="text-xs font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                        {br.profitMargin}%
                      </div>
                    </div>
                  </div>

                  {/* Baris Bawah: Total Transaksi, Jumlah Barber On-Duty, dan Skor Rating Kepuasan Pelanggan */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                    <span>Transaksi: <strong className="text-slate-700 dark:text-slate-300 tabular-nums">{br.transactions.toLocaleString("id-ID")}</strong></span>
                    <span>Barber: <strong className="text-slate-700 dark:text-slate-300 tabular-nums">{br.barbersOnDuty} On-Duty</strong></span>
                    <span className="flex items-center gap-0.5 font-bold text-amber-500">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {br.rating}
                    </span>
                  </div>
                </article>
              ))}
            </div>

            {/* Tampilan Desktop (hidden sm:block): Full Table wrapped in overflow-x-auto */}
            <div className="hidden sm:block w-full overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="py-2.5 px-3">Rank & Cabang</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Pendapatan (Rp)</th>
                    <th className="py-2.5 px-3 text-right">Target vs Real (%)</th>
                    <th className="py-2.5 px-3 text-right">Profit Margin (%)</th>
                    <th className="py-2.5 px-3 text-right">Total Transaksi</th>
                    <th className="py-2.5 px-3 text-center">Barber On-Duty</th>
                    <th className="py-2.5 px-3 text-center">Rating Pelanggan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredBranches.map((br) => (
                    <tr key={br.shortName} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-xs font-bold text-cyan-600 dark:text-cyan-300">
                            #{br.rank}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">{br.branch}</p>
                            <span className="text-[10px] text-cyan-600 dark:text-cyan-400">{br.badge}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Badge variant="success" className="px-2 py-0.5 text-[10px]">
                          {br.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(br.revenue)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums text-cyan-600 dark:text-cyan-400">
                        {br.targetAchievement}%
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums text-purple-600 dark:text-purple-400">
                        {br.profitMargin}%
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {br.transactions.toLocaleString("id-ID")} tx
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums text-slate-700 dark:text-slate-300">
                        {br.barbersOnDuty} Aktif
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-amber-500">
                        ★ {br.rating}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Additional BI Visualizations: Peak Hours & Barber Leaderboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        {/* Peak Hours Heatmap */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm sm:text-base font-semibold flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-orange-500" />
              Peak Hours Heatmap (Jam Sibuk)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
              {PEAK_HOURS.map((ph) => (
                <div
                  key={ph.hour}
                  className={cn(
                    "rounded-lg p-2 transition-all shadow-sm",
                    heatColor(ph.load)
                  )}
                >
                  <div className="text-[10px] font-medium opacity-80">{ph.hour}:00</div>
                  <div className="text-xs font-bold tabular-nums">{ph.load}%</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Barber Leaderboard */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm sm:text-base font-semibold flex items-center gap-2">
              <Scissors className="h-4 w-4 text-cyan-500" />
              Leaderboard Barber Terfavorit
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-2 space-y-2">
            {BARBER_LEADERS.slice(0, 4).map((b, idx) => (
              <div key={b.name} className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/10 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-[10px] font-bold text-cyan-600 dark:text-cyan-300">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{b.name}</p>
                    <p className="text-[10px] text-slate-500">{b.branch}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{formatRupiah(b.revenue)}</p>
                    <p className="text-[10px] text-slate-500">{b.totalJobs} order</p>
                  </div>
                  <span className="font-bold text-amber-500 text-[11px]">★ {b.rating}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

    </motion.div>
  );
}
