"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  CircleDollarSign,
  Clock3,
  MapPin,
  ScissorsIcon,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAttendanceDay } from "@/lib/hrm/hooks";
import type { BarberMonthlySummary } from "@/lib/hrm/types";
import { cn, formatRupiah } from "@/lib/utils";

interface BarberDashboardProps {
  barberId: string;
  barberName: string;
  branchName: string;
  branchAddress: string;
  summary: BarberMonthlySummary;
  monthLabel: string;
  mode: "supabase" | "demo";
}

/** Mock active queue. */
const DEMO_QUEUE = [
  { id: "q1", customer: "Andi Prasetyo", service: "Haircut + Shave", estDuration: "30 min", position: 1 },
  { id: "q2", customer: "Rizky Aditya", service: "Fade Cut", estDuration: "25 min", position: 2 },
  { id: "q3", customer: "Dedi Kurniawan", service: "Haircut Only", estDuration: "20 min", position: 3 },
];

export function BarberDashboard({
  barberId,
  branchName,
  branchAddress,
  summary,
  monthLabel,
}: BarberDashboardProps) {
  const { shift } = useAttendanceDay(barberId);
  const [queue, setQueue] = useState(DEMO_QUEUE);

  const hasClockedIn = !!shift.clockIn;
  const isOnShift = shift.isOpen;
  const statusVariant = !hasClockedIn ? "glass" : isOnShift ? "success" : "cyan";
  const statusLabel = !hasClockedIn ? "Belum Absen" : isOnShift ? "Sedang Bertugas" : "Selesai Shift";

  const todayCommission = summary.dailySeries[summary.dailySeries.length - 1]?.revenue
    ? Math.round(summary.dailySeries[summary.dailySeries.length - 1]!.revenue * 0.1)
    : 0;

  function handleStartCuts(queueId: string) {
    setQueue((prev) => prev.filter((q) => q.id !== queueId));
  }

  return (
    <div className="space-y-4">
      {/* ── Shift Status ───────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full rounded-2xl border bg-card p-4 shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Clock3 className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
            Status Shift Hari Ini
          </h2>
          <Badge variant={statusVariant}>{statusLabel}</Badge>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{branchName} · {branchAddress}</span>
        </div>
      </motion.section>

      {/* ── Performance 2×2 → 4 col on desktop ─────────────────────── */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Antrean", value: `${queue.length}`, sublabel: "menunggu", Icon: Users, color: "text-violet-600 dark:text-violet-300" },
          { label: "Total Potong", value: `${summary.transactions}`, sublabel: "bulan ini", Icon: ScissorsIcon, color: "text-cyan-600 dark:text-cyan-300" },
          { label: "Est. Komisi", value: formatRupiah(todayCommission), sublabel: "hari ini", Icon: CircleDollarSign, color: "text-emerald-600 dark:text-emerald-300" },
          { label: "Rating", value: summary.averageRating ? summary.averageRating.toFixed(1) : "—", sublabel: "rata-rata", Icon: Star, color: "text-amber-600 dark:text-amber-300" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border bg-card p-4 shadow-sm space-y-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl border bg-muted">
              <stat.Icon className={cn("h-4 w-4", stat.color)} />
            </span>
            <p className="mt-1.5 text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-white">{stat.value}</p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">{stat.sublabel}</p>
          </div>
        ))}
      </section>

      {/* ── Queue ────────────────────────────────────────── */}
      <section className="w-full rounded-2xl border bg-card p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <BarChart3 className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
            Antrean Aktif
          </h2>
          <Badge variant="glass">{queue.length} antrian</Badge>
        </div>
        {queue.length === 0 ? (
          <p className="rounded-2xl border border-dashed py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Tidak ada pelanggan dalam antrean saat ini.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {queue.map((item) => (
              <article key={item.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-muted text-xs font-bold text-slate-700 dark:text-slate-300">
                      #{item.position}
                    </span>
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.customer}</p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.service} · {item.estDuration}</p>
                </div>
                <Button type="button" size="sm" onClick={() => handleStartCuts(item.id)}
                  className="h-12 w-full rounded-xl text-sm font-semibold shadow-md active:scale-95 transition-all gap-2 sm:w-auto">
                  Mulai Cukur
                </Button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ── Monthly Progress ─────────────────────────────── */}
      <section className="w-full rounded-2xl border bg-card p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <TrendingUp className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
            Progres {monthLabel}
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border bg-muted/50 p-3 text-center">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Omset</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{formatRupiah(summary.revenue)}</p>
          </div>
          <div className="rounded-xl border bg-muted/50 p-3 text-center">
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Komisi</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{formatRupiah(summary.commission)}</p>
          </div>
        </div>
      </section>
    </div>
  );
}