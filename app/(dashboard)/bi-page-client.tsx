"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { ArrowUpRight, BarChart3, Building2, CalendarClock, CheckCircle2, Clock3, Crown, DollarSign, Scissors, Sparkles, Store, TrendingDown, TrendingUp, Trophy, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatRupiah } from "@/lib/utils";
import { BI_KPIS, PEAK_HOURS, BARBER_LEADERS, DAILY_REVENUE, WEEKLY_REVENUE, BRANCH_REVENUES } from "@/lib/bi-demo-data";

const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const itemUp: Variants = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const kpiIcons: Record<string, LucideIcon> = { revenue: DollarSign, "gross-margin": TrendingUp, aov: Scissors, transactions: BarChart3 };

function heatColor(l: number): string {
  if (l >= 90) return "bg-red-500/90 text-white";
  if (l >= 75) return "bg-orange-500/80 text-white";
  if (l >= 55) return "bg-amber-400/70 text-amber-950";
  if (l >= 35) return "bg-emerald-400/60 text-emerald-950";
  return "bg-white/20 text-slate-700 dark:text-slate-300";
}

const fmtShort = (v: number) => v >= 1e6 ? `${(v/1e6).toFixed(1)}jt` : `${(v/1e3).toFixed(0)}rb`;
interface GtProps { active?: boolean; payload?: Array<{value:number;dataKey:string;color:string}>; label?: string }
function GT({ active, payload, label }: GtProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/20 bg-slate-900/90 backdrop-blur-md px-3 py-2 shadow-xl">
      <p className="mb-1 text-xs font-semibold text-white">{label}</p>
      {payload.map((e) => (
        <p key={e.dataKey} className="text-xs" style={{ color: e.color }}>
          {(e.dataKey === "revenue" || e.dataKey === "aov") ? formatRupiah(e.value) : e.value.toLocaleString("id-ID")}
        </p>
      ))}
    </div>
  );
}

export default function BiPageClient() {
  const [tm, setTm] = useState<"daily" | "weekly">("daily");
  const done = 14;
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      <motion.div variants={itemUp} className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <Sparkles className="h-5 w-5 text-cyan-500" />
            Executive BI Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Dashboard analitik konsolidasi seluruh cabang BarberX</p>
        </div>
        <Badge variant="cyan"><Store className="h-3 w-3" /> 4 Cabang Aktif</Badge>
      </motion.div>
      <motion.div variants={itemUp} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
        {BI_KPIS.map((kpi) => {
          const Icon = kpiIcons[kpi.id] ?? TrendingUp;
          return (
            <Card key={kpi.id} className="glass-card group overflow-hidden">
              <CardContent className="p-3 sm:p-5">
                <div className="flex items-start justify-between">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{kpi.label}</p>
                    <p className={cn("text-base sm:text-xl font-bold tabular-nums tracking-tight", kpi.color)}>{kpi.value}</p>
                    <div className="flex items-center gap-1.5">
                      <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold", kpi.trend === "up" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-red-500/15 text-red-600 dark:text-red-400")}>
                        {kpi.trend === "up" ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                        {kpi.delta}
                      </span>
                      <span className="text-[10px] text-slate-400">{kpi.hint}</span>
                    </div>
                  </div>
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 dark:bg-white/5">
                    <Icon className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div variants={itemUp} className="lg:col-span-2">
          <Card className="glass-card h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4 text-cyan-500" />
                Tren Pendapatan
              </CardTitle>
              <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 p-0.5">
                {(["daily", "weekly"] as const).map((mode) => (
                  <button key={mode} onClick={() => setTm(mode)} className={cn("rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all", tm === mode ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300")}>
                    {mode === "daily" ? "Harian" : "Mingguan"}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="h-[250px] sm:h-[400px]">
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
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={fmtShort} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<GT />} />
                    <Area type="monotone" dataKey="revenue" stroke="#06b6d4" strokeWidth={2.5} fill="url(#gradRev)" dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "#06b6d4", fill: "#fff" }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={WEEKLY_REVENUE} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={fmtShort} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<GT />} />
                    <Bar dataKey="revenue" radius={[6, 6, 0, 0]} maxBarSize={48}>
                      {WEEKLY_REVENUE.map((e, i) => <Cell key={e.week} fill={i === WEEKLY_REVENUE.length - 1 ? "#06b6d4" : "rgba(6,182,212,0.35)"} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemUp}>
          <Card className="glass-card h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock3 className="h-4 w-4 text-amber-500" />
                Heatmap Jam Sibuk
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-[11px] text-slate-500">Intensitas antrian per jam · <span className="font-medium text-slate-700 dark:text-slate-300">Merah = peak hour</span></p>
              <div className="grid grid-cols-4 gap-1.5">
                {PEAK_HOURS.map((ph) => (
                  <div key={ph.hour} className={cn("flex flex-col items-center justify-center rounded-xl px-1 py-2.5 text-center transition-all hover:scale-105", heatColor(ph.load))}>
                    <span className="text-[10px] font-bold tabular-nums">{ph.hour}:00</span>
                    <span className="mt-0.5 text-lg font-black tabular-nums">{ph.load}</span>
                    <span className="text-[8px] opacity-70">antrian</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-center gap-3 text-[9px] text-slate-500">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-white/20" /> Rendah</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-400/60" /> Normal</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-amber-400/70" /> Sibuk</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-red-500/90" /> Peak</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div variants={itemUp} className="lg:col-span-2">
          <Card className="glass-card h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="h-4 w-4 text-amber-500" />
                Leaderboard Barber Terfavorit
              </CardTitle>
              <Badge variant="glass" className="text-[10px]"><Users className="h-2.5 w-2.5" /> Top 5 bulan ini</Badge>
            </CardHeader>
            <CardContent>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={BARBER_LEADERS} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                    <XAxis type="number" tickFormatter={fmtShort} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<GT />} />
                    <Bar dataKey="revenue" radius={[0, 8, 8, 0]} maxBarSize={32}>
                      {BARBER_LEADERS.map((_, i) => <Cell key={i} fill={i === 0 ? "#f59e0b" : i === 1 ? "#94a3b8" : i === 2 ? "#d97706" : "rgba(6,182,212,0.5)"} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-1.5">
                {BARBER_LEADERS.map((b, i) => (
                  <div key={b.name} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold", i === 0 ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white" : "bg-white/15 text-slate-700 dark:text-white")}>
                      #{i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {b.name}
                        {i === 0 && <Crown className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{b.branch} · {b.totalJobs} job · ⭐ {b.rating}</p>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-cyan-600 dark:text-cyan-400">{formatRupiah(b.revenue)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemUp}>
          <Card className="glass-card h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-4 w-4 text-violet-500" />
                Omset Antar-Cabang
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={BRANCH_REVENUES} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={fmtShort} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<GT />} />
                    <Bar dataKey="revenue" radius={[6, 6, 0, 0]} maxBarSize={40}>
                      {BRANCH_REVENUES.map((_, i) => <Cell key={i} fill={i === 0 ? "#8b5cf6" : i === 1 ? "#06b6d4" : i === 2 ? "#10b981" : "#f59e0b"} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {BRANCH_REVENUES.map((br, i) => {
                  const clr = ["text-violet-600 dark:text-violet-400", "text-cyan-600 dark:text-cyan-400", "text-emerald-600 dark:text-emerald-400", "text-amber-600 dark:text-amber-400"];
                  const bg = ["bg-violet-500/20 text-violet-600 dark:text-violet-300", "bg-cyan-500/20 text-cyan-600 dark:text-cyan-300", "bg-emerald-500/20 text-emerald-600 dark:text-emerald-300", "bg-amber-500/20 text-amber-600 dark:text-amber-300"];
                  return (
                    <div key={br.shortName} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={cn("grid h-6 w-6 place-items-center rounded-md text-[10px] font-bold", bg[i])}><Store className="h-3 w-3" /></span>
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">{br.shortName}</p>
                            <p className="text-[10px] text-slate-500">{br.transactions.toLocaleString("id-ID")} transaksi</p>
                          </div>
                        </div>
                        <span className={cn("text-sm font-bold tabular-nums", clr[i])}>{formatRupiah(br.revenue)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
      <motion.section variants={itemUp} className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              <Building2 className="h-[18px] w-[18px] text-cyan-600 dark:text-cyan-300" />
              Roadmap Modul ERP
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">Setiap modul dibangun bertahap dengan gate zero-error.</p>
          </div>
          <Badge variant="cyan"><CalendarClock className="h-3 w-3" /> {done} dari 14 modul selesai</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Company Profile & Landing Page</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 1</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Hero glassmorphic, katalog layanan, peta cabang, booking modal.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Design System Apple Glassmorphism</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 1</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">glass-card, glass-input, glass-button, dark/light toggle.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Supabase DDL & Auth PIN 6-Digit</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 2</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">26 tabel + 6 enum, login PIN 6-digit bcrypt lockout.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Multi-Branch RLS & RBAC Middleware</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 2</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Isolasi transaksi & stok per branch_id, proteksi rute per role.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">POS Kasir Offline-First PWA</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 3</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Dexie.js IndexedDB, service worker, split payment, QRIS.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Fraud Control & Rekonsiliasi Kas</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 3</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">PIN manager void/refund/diskon, audit log, cash drawer.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">HRM Geofencing GPS + Selfie</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 4</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Radius cabang diverifikasi Postgres, selfie clock-in/out.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Barber Self-Service Portal</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 4</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Tracker komisi progresif, haircut notes + foto, absensi cuti.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Purchasing & Auto-Reorder Point</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 5</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Form PO supplier, draft PO otomatis per vendor stok minimum.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Return to Vendor (RTV)</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 5</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Retur barang cacat + foto bukti, potong stok, nota debet.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Transfer Stok Antar-Cabang</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 5</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Alur Pending-Approved-Shipped-Received mutasi stok otomatis.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Finance, Akuntansi & Aset</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 6</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">CoA, jurnal double-entry, P&L, depresiasi garis lurus.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">CRM, Membership VIP & QA</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 7</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Poin loyalitas, happy hour promo engine, audit SOP.</p>
            </div>
          </div>
          <div className="glass-card flex items-start gap-3 p-4 border-emerald-400/30">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Executive BI Analytics</p>
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">Fase 8</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Heatmap jam sibuk, leaderboard barber, tren per cabang.</p>
            </div>
          </div>
        </div>
      </motion.section>
      <motion.section variants={itemUp} className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          <Sparkles className="h-[18px] w-[18px] text-cyan-600 dark:text-cyan-300" />
          Quick Access
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/pos", icon: Scissors, label: "POS Kasir", desc: "Transaksi harian", color: "from-cyan-500 to-blue-500" },
            { href: "/crm", icon: Users, label: "CRM & Membership", desc: "Pelanggan & promo", color: "from-violet-500 to-purple-500" },
            { href: "/quality-control", icon: CheckCircle2, label: "Quality Control", desc: "SOP & ulasan", color: "from-emerald-500 to-teal-500" },
            { href: "/finance", icon: DollarSign, label: "Finance & Akuntansi", desc: "CoA, jurnal, P&L", color: "from-amber-500 to-orange-500" },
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
