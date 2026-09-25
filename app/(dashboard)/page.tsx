"use client";

import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Database,
  Crown,
  Percent,
  Receipt,
  Scissors,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useWorkspace } from "@/components/providers/workspace-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { barbers, executiveKpis, peakHours } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

const kpiIcons: LucideIcon[] = [Wallet, Percent, Receipt, ClipboardList];

interface RoadmapModule {
  name: string;
  phase: string;
  description: string;
  done: boolean;
}

const roadmapModules: RoadmapModule[] = [
  {
    name: "Company Profile & Landing Page",
    phase: "Fase 1",
    description: "Hero glassmorphic, katalog layanan, peta cabang, booking modal.",
    done: true,
  },
  {
    name: "Design System Apple Glassmorphism",
    phase: "Fase 1",
    description: "glass-card, glass-input, glass-button, dark/light toggle.",
    done: true,
  },
  {
    name: "Supabase DDL & Auth PIN 6-Digit",
    phase: "Fase 2",
    description:
      "26 tabel + 6 enum, login PIN 6-digit bcrypt dengan lockout, login staff.",
    done: true,
  },
  {
    name: "Multi-Branch RLS & RBAC Middleware",
    phase: "Fase 2",
    description:
      "Isolasi transaksi & stok per branch_id, proteksi rute per role di edge.",
    done: true,
  },
  {
    name: "POS Kasir Offline-First PWA",
    phase: "Fase 3",
    description:
      "Dexie.js IndexedDB, service worker, split payment, QRIS dinamis, thermal & e-receipt.",
    done: true,
  },
  {
    name: "Fraud Control & Rekonsiliasi Kas",
    phase: "Fase 3",
    description:
      "PIN manager untuk void/refund/diskon, audit log, cash drawer handover.",
    done: true,
  },
  {
    name: "HRM Geofencing GPS + Selfie",
    phase: "Fase 4",
    description:
      "Radius cabang diverifikasi trigger Postgres, selfie clock-in/out ke Storage.",
    done: true,
  },
  {
    name: "Barber Self-Service Portal",
    phase: "Fase 4",
    description:
      "Tracker komisi progresif, haircut notes + foto, absensi & pengajuan cuti.",
    done: true,
  },
  {
    name: "Purchasing & Auto-Reorder Point",
    phase: "Fase 5",
    description:
      "Form PO supplier, draft PO otomatis per vendor saat stok menyentuh min_stock_alert, penerimaan sebagian.",
    done: true,
  },
  {
    name: "Return to Vendor (RTV)",
    phase: "Fase 5",
    description:
      "Retur barang cacat + foto bukti, potong stok, nota debet, jurnal Debit Utang Usaha / Kredit Persediaan.",
    done: true,
  },
  {
    name: "Transfer Stok Antar-Cabang",
    phase: "Fase 5",
    description:
      "Alur Pending → Approved → Shipped → Received dengan mutasi stok otomatis di cabang asal & tujuan.",
    done: true,
  },
  {
    name: "Finance, Akuntansi & Aset",
    phase: "Fase 6",
    description: "CoA, jurnal double-entry, P&L, depresiasi garis lurus.",
    done: false,
  },
  {
    name: "CRM, Membership VIP & QA",
    phase: "Fase 7",
    description: "Poin loyalitas, happy hour promo engine, audit SOP.",
    done: false,
  },
  {
    name: "Executive BI Analytics",
    phase: "Fase 8",
    description: "Heatmap jam sibuk, leaderboard barber, tren per cabang.",
    done: false,
  },
];

export default function DashboardPage() {
  const { activeBranch, user, dataSource } = useWorkspace();

  const leaderboard = [...barbers].sort((a, b) => b.rating - a.rating);
  const maxLoad = Math.max(...peakHours.map((hour) => hour.load));
  const completedModules = roadmapModules.filter((module) => module.done).length;

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="space-y-5"
    >
      {/* ── Welcome banner ───────────────────────────────────────────── */}
      <section className="glass-card relative overflow-hidden p-6 sm:p-7">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <Badge variant={dataSource === "supabase" ? "success" : "warning"}>
              <Sparkles className="h-3 w-3" />
              {dataSource === "supabase"
                ? "Supabase terhubung · RLS aktif"
                : "Mode demo · backend belum terhubung"}
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Selamat datang kembali, {user.name.split(" ")[0]} 👋
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Ringkasan performa {activeBranch.name} hari ini. Login PIN staff,
              proteksi rute per role, dan isolasi data per cabang sudah aktif —
              kasir, stok, dan komisi barber tersinkron ke dashboard ini.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild size="lg">
              <Link href="/company-profile">
                <Store />
                Lihat Company Profile
              </Link>
            </Button>
            <Button asChild size="lg" variant="glass">
              <Link href="/pos" className="text-slate-900 dark:text-white">
                <ShoppingCart />
                Buka POS Kasir
              </Link>
            </Button>
            <Button asChild size="lg" variant="glass">
              <Link
                href="/barber-portal"
                className="text-slate-900 dark:text-white"
              >
                <Scissors />
                Portal Barber
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {dataSource === "demo" ? (
        <section className="glass-card flex flex-col gap-3 border-amber-400/30 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-400/30 bg-amber-400/15">
              <Database className="h-5 w-5 text-amber-600 dark:text-amber-300" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Data contoh — backend Supabase belum terhubung
              </p>
              <p className="max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300/90">
                Skema 26 tabel, RLS isolasi per cabang, dan login PIN 6-digit
                sudah siap di folder <code>supabase/</code>. Isi .env.local lalu
                jalankan <code>npx supabase db push</code> agar dashboard
                menampilkan data live.
              </p>
            </div>
          </div>
          <Button asChild variant="glass" size="sm">
            <Link href="/login" className="text-slate-900 dark:text-white">
              <Database />
              Status koneksi
            </Link>
          </Button>
        </section>
      ) : null}

      {/* ── KPI grid ─────────────────────────────────────────────────── */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {executiveKpis.map((kpi, index) => {
          const Icon = kpiIcons[index] ?? Wallet;
          const isUp = kpi.trend === "up";

          return (
            <motion.div
              key={kpi.id}
              variants={fadeUp}
              initial="hidden"
              animate="show"
              transition={{ delay: index * 0.05 }}
            >
              <Card className="h-full transition-transform duration-300 hover:-translate-y-1">
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-start justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/25 bg-white/15 text-cyan-700 dark:text-cyan-300">
                      <Icon className="h-5 w-5" strokeWidth={1.9} />
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold",
                        isUp
                          ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-700 dark:text-emerald-300"
                          : "border-red-400/30 bg-red-400/15 text-red-700 dark:text-red-300",
                      )}
                    >
                      {isUp ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {kpi.delta}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-600 dark:text-slate-400">
                      {kpi.label}
                    </p>
                    <p className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                      {kpi.value}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {kpi.hint}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </section>

      {/* ── Peak hours + leaderboard ─────────────────────────────────── */}
      <section className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
              Heatmap Jam Sibuk
            </CardTitle>
            <Badge variant="glass">Hari ini · {activeBranch.city}</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex h-40 items-end gap-2">
              {peakHours.map((hour) => (
                <div key={hour.hour} className="group flex-1 space-y-2">
                  <div className="relative h-36 w-full overflow-hidden rounded-xl border border-white/15 bg-white/5 dark:border-white/10">
                    <div
                      className="absolute bottom-0 w-full rounded-t-lg bg-gradient-to-t from-cyan-500/40 to-blue-500/80 transition-all duration-300 group-hover:from-cyan-400/60 group-hover:to-blue-400/90"
                      style={{ height: `${(hour.load / maxLoad) * 100}%` }}
                    />
                  </div>
                  <p className="text-center text-[10px] font-medium text-slate-600 dark:text-slate-400">
                    {hour.hour}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Puncak transaksi pukul 18:00 (100% kapasitas). Rekomendasi:
              tambah 1 barber shift malam di cabang ini.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500 dark:text-amber-300" />
              Leaderboard Barber
            </CardTitle>
            <Badge variant="glass">
              <Users className="h-3 w-3" />
              {leaderboard.length} barber
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {leaderboard.map((barber, index) => (
              <div
                key={barber.id}
                className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-3 dark:border-white/10"
              >
                <span
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-bold",
                    index === 0
                      ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white"
                      : "bg-white/15 text-slate-800 dark:text-white",
                  )}
                >
                  #{index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {barber.name}
                    {index === 0 ? (
                      <Crown className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                    {barber.specialty} · {barber.commissionTier}
                  </p>
                </div>
                <Badge variant={barber.isActiveToday ? "success" : "warning"}>
                  {barber.rating}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* ── Module roadmap ───────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              <Building2 className="h-[18px] w-[18px] text-cyan-600 dark:text-cyan-300" />
              Roadmap Modul ERP
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Setiap modul dibangun bertahap dengan gate zero-error sebelum
              commit & push.
            </p>
          </div>
          <Badge variant="cyan">
            <CalendarClock className="h-3 w-3" />
            {completedModules} dari {roadmapModules.length} modul selesai
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {roadmapModules.map((module) => (
            <div
              key={module.name}
              className={cn(
                "glass-card flex items-start gap-3 p-4",
                module.done && "border-emerald-400/30",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border",
                  module.done
                    ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300"
                    : "border-white/20 bg-white/10 text-slate-500 dark:text-slate-400",
                )}
              >
                {module.done ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <ArrowUpRight className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {module.name}
                  </p>
                  <Badge
                    variant={module.done ? "success" : "glass"}
                    className="shrink-0 px-1.5 py-0 text-[10px]"
                  >
                    {module.phase}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {module.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
