"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowUpRight, BarChart3, Building2, CheckCircle2,
  Clock3, Crown, CreditCard, DollarSign, Package, Phone, PlayCircle, Plus,
  Scissors, ShoppingBag, Sparkles, Store, TrendingDown, TrendingUp,
  Trophy, Users,
} from "lucide-react";
import {
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { PeakHoursHeatmap } from "@/components/bi/peak-hours-heatmap";
import { cn, formatRupiah } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import {
  BARBER_LEADERS, DAILY_REVENUE, WEEKLY_REVENUE,
  BRANCH_REVENUES, CATEGORY_CONTRIBUTION,
} from "@/lib/bi-demo-data";

/* ─── Animation ────────────────────────────────────────────────────── */
const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const itemUp: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

/* ─── Operational KPI seed data ────────────────────────────────────── */
const OPERATIONAL_KPIS = [
  { id: "revenue", label: "Omset Hari Ini", value: "Rp 12.450.000", delta: "+8,2%", trend: "up" as const, hint: "vs kemarin", color: "text-emerald-600 dark:text-emerald-400", icon: DollarSign },
  { id: "transactions", label: "Total Transaksi", value: "127", delta: "+12", trend: "up" as const, hint: "pelanggan", color: "text-cyan-600 dark:text-cyan-400", icon: Users },
  { id: "chairs", label: "Kursi Aktif", value: "8 / 12", delta: "67%", trend: "up" as const, hint: "station on-duty", color: "text-violet-600 dark:text-violet-400", icon: Scissors },
  { id: "lowstock", label: "Stok Menipis", value: "5", delta: "item", trend: "down" as const, hint: "perlu restock", color: "text-amber-600 dark:text-amber-400", icon: Package },
];

/* ─── Active Queue ────────────────────────────────────────────────── */
type QueueStatus = "menunggu" | "sedang" | "selesai";
interface QueueItem { id: number; customer: string; barber: string; service: string; startTime: string; estEnd: string; status: QueueStatus }
const ACTIVE_QUEUE: QueueItem[] = [
  { id: 1, customer: "Andi Prasetyo", barber: "Rizky P.", service: "Haircut + Pomade", startTime: "14:30", estEnd: "15:00", status: "sedang" },
  { id: 2, customer: "Budi Santoso", barber: "Bayu A.", service: "Haircut Classic", startTime: "14:35", estEnd: "15:05", status: "sedang" },
  { id: 3, customer: "Dedi Kurniawan", barber: "Agus S.", service: "Grooming Spa", startTime: "14:45", estEnd: "15:30", status: "menunggu" },
  { id: 4, customer: "Eko Prasetyo", barber: "Fajar N.", service: "Haircut + Shave", startTime: "15:00", estEnd: "15:35", status: "menunggu" },
  { id: 5, customer: "Firmansyah", barber: "Dimas S.", service: "Hair Coloring", startTime: "14:20", estEnd: "15:20", status: "selesai" },
];
const QUEUE_STATUS_STYLE: Record<QueueStatus, { label: string; cls: string }> = {
  menunggu: { label: "Menunggu", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30" },
  sedang: { label: "Sedang Dicukur", cls: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30" },
  selesai: { label: "Selesai", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" },
};

/* ─── Barber On-Duty ──────────────────────────────────────────────── */
type BarberStatus = "available" | "busy" | "break";
interface BarberOnDuty { id: number; name: string; initials: string; status: BarberStatus; customer?: string; service?: string }
const BARBERS_ON_DUTY: BarberOnDuty[] = [
  { id: 1, name: "Rizky Pratama", initials: "RP", status: "busy", customer: "Andi P.", service: "Haircut" },
  { id: 2, name: "Bayu Anggara", initials: "BA", status: "busy", customer: "Budi S.", service: "Classic Cut" },
  { id: 3, name: "Agus Setiawan", initials: "AS", status: "available" },
  { id: 4, name: "Fajar Nugroho", initials: "FN", status: "busy", customer: "Eko P.", service: "Haircut + Shave" },
  { id: 5, name: "Dimas Saputra", initials: "DS", status: "busy", customer: "Firmansyah", service: "Coloring" },
  { id: 6, name: "Yoga Pratama", initials: "YP", status: "break" },
];
const BARBER_STATUS_STYLE: Record<BarberStatus, { label: string; dot: string; badge: string }> = {
  available: { label: "Available", dot: "bg-emerald-500", badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" },
  busy: { label: "Busy", dot: "bg-red-500", badge: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30" },
  break: { label: "Break", dot: "bg-amber-500", badge: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30" },
};

/* ─── Helpers ─────────────────────────────────────────────────────── */
const fmtShort = (v: number) => v >= 1e6 ? `${(v / 1e6).toFixed(1)}jt` : `${(v / 1e3).toFixed(0)}rb`;
interface GtProps { active?: boolean; payload?: Array<{ value: number; dataKey: string; color: string }>; label?: string }
function GT({ active, payload, label }: GtProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/20 bg-slate-900/90 backdrop-blur-md px-3 py-2 shadow-xl">
      <p className="mb-1 text-xs font-semibold text-white">{label}</p>
      {payload.map((e) => (
        <p key={e.dataKey} className="text-xs" style={{ color: e.color }}>
          {e.dataKey === "revenue" || e.dataKey === "aov" ? formatRupiah(e.value) : e.value.toLocaleString("id-ID")}
        </p>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════ */
export default function BiPageClient() {
  const [tm, setTm] = useState<"daily" | "weekly">("daily");
  const { branches, activeBranchId, setActiveBranchId } = useWorkspace();

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="space-y-4 sm:space-y-5 overflow-x-hidden"
    >
      {/* ── 1. Header + Branch Switcher + Quick Actions ────────────── */}
      <motion.div variants={itemUp} className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <Sparkles className="h-5 w-5 text-cyan-500" />
              Dashboard Operasional
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Ringkasan real-time operasional hari ini
            </p>
          </div>
          <Select
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            className="w-full sm:w-56 h-10 sm:h-11 text-xs sm:text-sm"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — {b.city}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <Link href="/erp-barber/pos" className="w-full sm:w-auto">
            <Button variant="primary" className="w-full sm:w-auto h-10 sm:h-11 text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              Transaksi Kasir Baru
            </Button>
          </Link>
          <Link href="/erp-barber/pos/transactions" className="w-full sm:w-auto">
            <Button variant="glass" className="w-full sm:w-auto h-10 sm:h-11 text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              Antrean Baru
            </Button>
          </Link>
        </div>
      </motion.div>

      {/* ── 2. KPI Ringkasan (2-col mobile / 4-col desktop) ───────── */}
      <motion.div variants={itemUp} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
        {OPERATIONAL_KPIS.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.id} className="glass-card group overflow-hidden">
              <CardContent className="p-3 sm:p-5">
                <div className="flex items-start justify-between">
                  <div className="space-y-1.5">
                    <p className="text-[11px] sm:text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{kpi.label}</p>
                    <p className={cn("text-sm sm:text-xl font-bold tabular-nums tracking-tight", kpi.color)}>{kpi.value}</p>
                    <div className="flex items-center gap-1.5">
                      <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold", kpi.trend === "up" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-red-500/15 text-red-600 dark:text-red-400")}>
                        {kpi.trend === "up" ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                        {kpi.delta}
                      </span>
                      <span className="text-[10px] text-slate-400">{kpi.hint}</span>
                    </div>
                  </div>
                  <div className="grid h-8 w-8 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-xl bg-white/10 dark:bg-white/5">
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400 dark:text-slate-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>


      {/* ── 3. Revenue Chart + Peak Hours Heatmap ──────────────────── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div variants={itemUp} className="lg:col-span-2 min-w-0">
          <Card className="glass-card h-full overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <TrendingUp className="h-4 w-4 text-cyan-500" />
                Tren Pendapatan
              </CardTitle>
              <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 p-0.5">
                {(["daily", "weekly"] as const).map((mode) => (
                  <button key={mode} onClick={() => setTm(mode)}
                    className={cn("rounded-lg px-2 sm:px-2.5 py-1 text-[11px] font-semibold transition-all", tm === mode ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300")}>
                    {mode === "daily" ? "Harian" : "Mingguan"}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <div className="w-full overflow-x-auto no-scrollbar pb-2">
                <div className="h-[200px] sm:h-[280px] min-w-[260px]">
                  {tm === "daily" ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={DAILY_REVENUE} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={0} />
                        <YAxis tickFormatter={fmtShort} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={42} />
                        <Tooltip content={<GT />} />
                        <Area type="monotone" dataKey="revenue" stroke="#06b6d4" strokeWidth={2} fill="url(#gradRev)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#06b6d4", fill: "#fff" }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={WEEKLY_REVENUE} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={0} />
                        <YAxis tickFormatter={fmtShort} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={42} />
                        <Tooltip content={<GT />} />
                        <Bar dataKey="revenue" radius={[6, 6, 0, 0]} maxBarSize={40}>
                          {WEEKLY_REVENUE.map((e, i) => (
                            <Cell key={e.week} fill={i === WEEKLY_REVENUE.length - 1 ? "#06b6d4" : "rgba(6,182,212,0.35)"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemUp} className="min-w-0">
          <PeakHoursHeatmap />
        </motion.div>
      </div>


      {/* ── 4. Sales Proportion (Layanan vs Produk Retail) ────────── */}
      <motion.div variants={itemUp}>
        <Card className="glass-card overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              <ShoppingBag className="h-4 w-4 text-violet-500" />
              Proporsi Penjualan
            </CardTitle>
            <Badge variant="glass" className="text-[10px]">
              <BarChart3 className="h-2.5 w-2.5" /> Hari ini
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="w-full overflow-x-auto no-scrollbar pb-2">
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 min-w-[280px]">
                <div className="h-[200px] w-full sm:w-[240px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={CATEGORY_CONTRIBUTION} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                        {CATEGORY_CONTRIBUTION.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: "1px solid rgba(255,255,255,0.15)", background: "rgba(15,23,42,0.9)", backdropFilter: "blur(8px)", fontSize: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 flex-wrap justify-center">
                  {CATEGORY_CONTRIBUTION.map((cat) => (
                    <div key={cat.name} className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-sm shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {cat.name} <span className="font-semibold">{cat.value}%</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>


      {/* ── 5. Active Queue ───────────────────────────────────────── */}
      <motion.div variants={itemUp}>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              <Clock3 className="h-4 w-4 text-cyan-500" />
              Antrean Aktif
            </CardTitle>
            <Badge variant="cyan" className="text-[10px]">
              <Users className="h-2.5 w-2.5" /> {ACTIVE_QUEUE.filter((q) => q.status !== "selesai").length} aktif
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Mobile: stacked cards */}
            <div className="flex flex-col gap-2.5 sm:hidden">
              {ACTIVE_QUEUE.map((q) => {
                const st = QUEUE_STATUS_STYLE[q.status];
                return (
                  <div key={q.id} className="rounded-xl border border-white/15 bg-white/5 dark:bg-white/[0.03] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{q.customer}</p>
                      <Badge variant="glass" className={cn("shrink-0 text-[10px] border", st.cls)}>{st.label}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                      <div className="text-slate-500">Barber</div>
                      <div className="text-right font-medium text-slate-900 dark:text-white">{q.barber}</div>
                      <div className="text-slate-500">Layanan</div>
                      <div className="text-right font-medium text-slate-900 dark:text-white">{q.service}</div>
                      <div className="text-slate-500">Waktu</div>
                      <div className="text-right font-medium text-slate-900 dark:text-white">{q.startTime} — {q.estEnd}</div>
                    </div>
                    {q.status === "menunggu" && (
                      <div className="flex gap-2 pt-1">
                        <Button variant="primary" size="sm" className="flex-1 h-8 text-[11px]"><Phone className="h-3 w-3" /> Panggil</Button>
                        <Button variant="glass" size="sm" className="flex-1 h-8 text-[11px]"><PlayCircle className="h-3 w-3" /> Mulai Cukur</Button>
                      </div>
                    )}
                    {q.status === "sedang" && (
                      <div className="pt-1">
                        <Link href="/erp-barber/pos" className="w-full">
                          <Button variant="primary" size="sm" className="w-full h-8 text-[11px]"><CreditCard className="h-3 w-3" /> Lanjut ke Kasir / POS</Button>
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {/* Desktop: table */}
            <div className="hidden sm:block overflow-x-auto no-scrollbar">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-500">
                    <th className="pb-2 font-medium">Pelanggan</th>
                    <th className="pb-2 font-medium">Barber</th>
                    <th className="pb-2 font-medium">Layanan</th>
                    <th className="pb-2 font-medium">Waktu</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {ACTIVE_QUEUE.map((q) => {
                    const st = QUEUE_STATUS_STYLE[q.status];
                    return (
                      <tr key={q.id} className="text-slate-700 dark:text-slate-300">
                        <td className="py-2.5 font-medium text-slate-900 dark:text-white">{q.customer}</td>
                        <td className="py-2.5">{q.barber}</td>
                        <td className="py-2.5">{q.service}</td>
                        <td className="py-2.5 tabular-nums">{q.startTime} — {q.estEnd}</td>
                        <td className="py-2.5"><Badge variant="glass" className={cn("text-[10px] border", st.cls)}>{st.label}</Badge></td>
                        <td className="py-2.5 text-right">
                          {q.status === "menunggu" && (
                            <div className="flex justify-end gap-1.5">
                              <Button variant="glass" size="sm" className="h-7 px-2 text-[10px]"><Phone className="h-3 w-3" /> Panggil</Button>
                              <Button variant="primary" size="sm" className="h-7 px-2 text-[10px]"><PlayCircle className="h-3 w-3" /> Mulai</Button>
                            </div>
                          )}
                          {q.status === "sedang" && (
                            <Link href="/erp-barber/pos"><Button variant="primary" size="sm" className="h-7 px-2 text-[10px]"><CreditCard className="h-3 w-3" /> POS</Button></Link>
                          )}
                          {q.status === "selesai" && <span className="text-[10px] text-slate-400">—</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>


      {/* ── 6. Barber On-Duty Status ──────────────────────────────── */}
      <motion.div variants={itemUp}>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              <Scissors className="h-4 w-4 text-emerald-500" />
              Status Barber On-Duty
            </CardTitle>
            <Badge variant="glass" className="text-[10px]">
              <Users className="h-2.5 w-2.5" /> {BARBERS_ON_DUTY.filter((b) => b.status !== "break").length} aktif
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {BARBERS_ON_DUTY.map((b) => {
                const bs = BARBER_STATUS_STYLE[b.status];
                return (
                  <div key={b.id} className="flex flex-col items-center gap-2 rounded-xl border border-white/15 bg-white/5 dark:bg-white/[0.03] p-3 text-center transition-all">
                    <div className="relative">
                      <div className={cn("grid h-10 w-10 sm:h-12 sm:w-12 place-items-center rounded-full text-sm sm:text-base font-bold",
                        b.status === "available" ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-300"
                          : b.status === "busy" ? "bg-red-500/20 text-red-600 dark:text-red-300"
                          : "bg-amber-500/20 text-amber-600 dark:text-amber-300"
                      )}>
                        {b.initials}
                      </div>
                      <span className={cn("absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900", bs.dot)} />
                    </div>
                    <div className="min-w-0 w-full">
                      <p className="truncate text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">{b.name}</p>
                      <Badge variant="glass" className={cn("mt-1 text-[9px] sm:text-[10px] border w-full justify-center", bs.badge)}>{bs.label}</Badge>
                      {b.customer && <p className="mt-1 truncate text-[10px] text-slate-500">{b.customer} · {b.service}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>


      {/* ── 7. Leaderboard Barber + Omset Antar-Cabang ────────────── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div variants={itemUp} className="lg:col-span-2">
          <Card className="glass-card h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Trophy className="h-4 w-4 text-amber-500" />
                Leaderboard Barber Terfavorit
              </CardTitle>
              <Badge variant="glass" className="text-[10px]"><Users className="h-2.5 w-2.5" /> Top 5 bulan ini</Badge>
            </CardHeader>
            <CardContent>
              <div className="w-full overflow-x-auto no-scrollbar pb-2">
                <div className="h-[220px] sm:h-[260px] min-w-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={BARBER_LEADERS} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                      <XAxis type="number" tickFormatter={fmtShort} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <Tooltip content={<GT />} />
                      <Bar dataKey="revenue" radius={[0, 8, 8, 0]} maxBarSize={32}>
                        {BARBER_LEADERS.map((_, i) => (
                          <Cell key={i} fill={i === 0 ? "#f59e0b" : i === 1 ? "#94a3b8" : i === 2 ? "#d97706" : "rgba(6,182,212,0.5)"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {BARBER_LEADERS.map((b, i) => (
                  <div key={b.name} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <span className={cn("grid h-7 w-7 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-lg text-[10px] sm:text-xs font-bold", i === 0 ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white" : "bg-white/15 text-slate-700 dark:text-white")}>
                      #{i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                        {b.name}
                        {i === 0 && <Crown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-500 dark:text-amber-300" />}
                      </p>
                      <p className="truncate text-[10px] sm:text-[11px] text-slate-500">{b.branch} · {b.totalJobs} job · ⭐ {b.rating}</p>
                    </div>
                    <span className="text-xs sm:text-sm font-bold tabular-nums text-cyan-600 dark:text-cyan-400">{formatRupiah(b.revenue)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>


        <motion.div variants={itemUp}>
          <Card className="glass-card h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Building2 className="h-4 w-4 text-violet-500" />
                Omset Antar-Cabang
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="w-full overflow-x-auto no-scrollbar pb-2">
                <div className="h-[180px] sm:h-[200px] min-w-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={BRANCH_REVENUES} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <YAxis tickFormatter={fmtShort} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <Tooltip content={<GT />} />
                      <Bar dataKey="revenue" radius={[6, 6, 0, 0]} maxBarSize={40}>
                        {BRANCH_REVENUES.map((_, i) => (
                          <Cell key={i} fill={i === 0 ? "#8b5cf6" : i === 1 ? "#06b6d4" : i === 2 ? "#10b981" : "#f59e0b"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="space-y-2">
                {BRANCH_REVENUES.map((br, i) => {
                  const clr = ["text-violet-600 dark:text-violet-400", "text-cyan-600 dark:text-cyan-400", "text-emerald-600 dark:text-emerald-400", "text-amber-600 dark:text-amber-400"];
                  const bg = ["bg-violet-500/20 text-violet-600 dark:text-violet-300", "bg-cyan-500/20 text-cyan-600 dark:text-cyan-300", "bg-emerald-500/20 text-emerald-600 dark:text-emerald-300", "bg-amber-500/20 text-amber-600 dark:text-amber-300"];
                  return (
                    <div key={br.shortName} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={cn("grid h-5 w-5 sm:h-6 sm:w-6 place-items-center rounded-md text-[10px] font-bold", bg[i])}><Store className="h-3 w-3" /></span>
                          <div>
                            <p className="text-[11px] sm:text-xs font-semibold text-slate-900 dark:text-white">{br.shortName}</p>
                            <p className="text-[9px] sm:text-[10px] text-slate-500">{br.transactions.toLocaleString("id-ID")} transaksi</p>
                          </div>
                        </div>
                        <span className={cn("text-xs sm:text-sm font-bold tabular-nums", clr[i])}>{formatRupiah(br.revenue)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>


      {/* ── 8. Quick Access ───────────────────────────────────────── */}
      <motion.section variants={itemUp} className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          <Sparkles className="h-[18px] w-[18px] text-cyan-600 dark:text-cyan-300" />
          Quick Access
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/erp-barber/pos", icon: Scissors, label: "POS Kasir", desc: "Transaksi harian", color: "from-cyan-500 to-blue-500" },
            { href: "/erp-barber/crm/customers", icon: Users, label: "CRM & Membership", desc: "Pelanggan & promo", color: "from-violet-500 to-purple-500" },
            { href: "/erp-barber/qc/inspections", icon: CheckCircle2, label: "Quality Control", desc: "SOP & ulasan", color: "from-emerald-500 to-teal-500" },
            { href: "/erp-barber/finance/coa", icon: DollarSign, label: "Finance & Akuntansi", desc: "CoA, jurnal, P&L", color: "from-amber-500 to-orange-500" },
          ].map((link) => (
            <Link key={link.href} href={link.href}>
              <Card className="glass-card group cursor-pointer transition-all hover:scale-[1.02] hover:shadow-xl">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md", link.color)}>
                    <link.icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{link.label}</p>
                    <p className="text-[11px] text-slate-500">{link.desc}</p>
                  </div>
                  <ArrowUpRight className="ml-auto h-4 w-4 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </motion.section>
    </motion.div>
  );
}
