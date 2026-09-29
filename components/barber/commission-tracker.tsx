"use client";

import { motion } from "framer-motion";
import {
  Award,
  Crown,
  Database,
  Loader2,
  Percent,
  RefreshCw,
  Scissors,
  Smartphone,
  Star,
  Target,
  TrendingUp,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { computeCommissionProgress } from "@/lib/hrm/commission";
import { formatDateKey } from "@/lib/hrm/period";
import type { BarberMonthlySummary, CommissionTier } from "@/lib/hrm/types";
import { cn, formatRupiah } from "@/lib/utils";

interface CommissionTrackerProps {
  summary: BarberMonthlySummary;
  tiers: CommissionTier[];
  monthLabel: string;
  /** Where the numbers came from — a database snapshot or this device. */
  source: "server" | "device";
  isDemo: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
}

/**
 * Real-time progressive commission tracker.
 *
 * Tiers are revenue bands: the percentage attached to the band the barber's
 * month-to-date revenue currently falls into is the one they earn, and the bar
 * shows the distance to the next band — including the bonus it unlocks, because
 * "Rp 250.000" motivates more than "12%".
 */
export function CommissionTracker({
  summary,
  tiers,
  monthLabel,
  source,
  isDemo,
  isRefreshing,
  onRefresh,
}: CommissionTrackerProps) {
  const progress = computeCommissionProgress({
    revenue: summary.revenue,
    commission: summary.commission,
    transactions: summary.transactions,
    services: summary.services,
    averageRating: summary.averageRating,
    tiers,
  });

  const peak = summary.dailySeries.reduce(
    (max, day) => Math.max(max, day.revenue),
    0,
  );
  const activeDays = summary.dailySeries.filter((day) => day.revenue > 0).length;

  return (
    <div className="space-y-4">
      {/* ── Headline ─────────────────────────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-cyan-500/20 via-blue-600/10 to-violet-500/20 p-4 sm:p-6 shadow-xl backdrop-blur-xl"
      >
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-100/90">
              Omset {monthLabel}
            </p>
            <div className="flex items-center gap-1.5">
              <Badge variant={source === "server" ? "success" : "glass"}>
                {source === "server" ? (
                  <Database className="h-3 w-3" />
                ) : (
                  <Smartphone className="h-3 w-3" />
                )}
                {source === "server" ? "Database" : "Perangkat"}
              </Badge>
              {isDemo ? <Badge variant="warning">Demo</Badge> : null}
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {formatRupiah(summary.revenue)}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-cyan-100/80">
              <TrendingUp className="h-3.5 w-3.5" />
              {activeDays} hari produktif · {summary.transactions} transaksi
            </p>
          </div>

          {/* Tier + progress */}
          <div className="space-y-2.5 rounded-2xl border border-white/15 bg-white/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                <Crown className="h-4 w-4 text-amber-300" />
                {progress.activeTier?.name ?? "Belum ada tier"}
              </span>
              <Badge variant="cyan">
                <Percent className="h-3 w-3" />
                Komisi {progress.activeTier?.commissionPercentage ?? 0}%
              </Badge>
            </div>

            <div className="space-y-1.5">
              <div className="relative h-3 w-full overflow-hidden rounded-full border border-white/15 bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress.progressPercent}%` }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 shadow-[0_0_16px_rgba(34,211,238,0.5)]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-cyan-100/90">{progress.progressLabel}</span>
                <span className="tabular-nums text-cyan-100/80">
                  {progress.isMaxTier
                    ? "Tier maksimum"
                    : `${formatRupiah(progress.remainingToNext)} lagi`}
                </span>
              </div>
            </div>

            {progress.nextTier ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2">
                <Target className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <p className="text-[11px] leading-relaxed text-amber-100">
                  Capai {formatRupiah(progress.milestone)} untuk naik ke{" "}
                  <strong className="font-semibold">
                    {progress.nextTier.name}
                  </strong>{" "}
                  (komisi {progress.nextTier.commissionPercentage}%
                  {progress.bonusOnReach > 0
                    ? ` + bonus ${formatRupiah(progress.bonusOnReach)}`
                    : ""}
                  )
                </p>
              </div>
            ) : (
              <p className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2 text-[11px] text-emerald-100">
                <Award className="h-3.5 w-3.5 shrink-0" />
                Anda berada di tier tertinggi bulan ini. Pertahankan!
              </p>
            )}
          </div>

          <Button
            type="button"
            variant="glass"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="w-full text-slate-900 dark:text-white"
          >
            {isRefreshing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Muat Ulang Capaian
          </Button>
        </div>
      </motion.section>

      {/* ── Stat grid ────────────────────────────────────────────────────── */}
      <section className="grid grid-cols-2 gap-3">
        {[
          {
            label: "Komisi Terkumpul",
            value: formatRupiah(summary.commission),
            Icon: Percent,
          },
          {
            label: "Transaksi",
            value: `${summary.transactions}`,
            Icon: TrendingUp,
          },
          {
            label: "Layanan Selesai",
            value: `${summary.services}`,
            Icon: Scissors,
          },
          {
            label: "Rating Pelanggan",
            value: summary.averageRating ? summary.averageRating.toFixed(1) : "—",
            Icon: Star,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-md"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl border border-white/15 bg-white/10">
              <stat.Icon className="h-4 w-4 text-cyan-300" />
            </span>
            <p className="mt-2.5 text-[10px] uppercase tracking-wide text-slate-400">
              {stat.label}
            </p>
            <p className="text-lg font-semibold tabular-nums text-white">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* ── Daily chart ──────────────────────────────────────────────────── */}
      <section className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-6 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <TrendingUp className="h-4 w-4 text-cyan-300" />
            Grafik Harian
          </h3>
          <Badge variant="glass">
            {summary.dailySeries.length} hari · puncak {formatRupiah(peak)}
          </Badge>
        </div>

        {peak === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-white/20 py-8 text-center text-xs text-slate-400">
            Belum ada transaksi bulan ini. Grafik akan terisi otomatis setelah
            layanan pertama selesai di kasir.
          </p>
        ) : (
          <>
            <div className="mt-4 flex h-32 items-end gap-[3px]">
              {summary.dailySeries.map((day) => (
                <div
                  key={day.date}
                  className="group relative flex-1"
                  title={`${formatDateKey(day.date)} · ${formatRupiah(day.revenue)}`}
                >
                  <div className="relative h-32 w-full overflow-hidden rounded-sm bg-white/5">
                    <div
                      className={cn(
                        "absolute bottom-0 w-full rounded-sm transition-all duration-500",
                        day.revenue > 0
                          ? "bg-gradient-to-t from-cyan-500/60 to-violet-400"
                          : "bg-transparent",
                      )}
                      style={{
                        height: `${peak > 0 ? (day.revenue / peak) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-slate-400">
              <span>{formatDateKey(summary.dailySeries[0]?.date ?? "")}</span>
              <span>
                {formatDateKey(
                  summary.dailySeries[summary.dailySeries.length - 1]?.date ?? "",
                )}
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
