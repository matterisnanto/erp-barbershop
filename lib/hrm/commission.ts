import type { CommissionTier } from "@/lib/hrm/types";
import { localDayKey, monthLabelOf } from "@/lib/hrm/period";

/**
 * Progressive commission tracker math.
 *
 * Tiers are "revenue bands": the barber's percentage is the one attached to
 * the band their month-to-date revenue currently falls into, and the tracker
 * shows how far the next band is.
 */

export interface CommissionProgress {
  revenue: number;
  commission: number;
  transactions: number;
  services: number;
  averageRating: number | null;
  activeTier: CommissionTier | null;
  nextTier: CommissionTier | null;
  /** Revenue that must be reached to take the next tier. */
  milestone: number;
  progressPercent: number;
  remainingToNext: number;
  bonusOnReach: number;
  /** Human label, e.g. "82% menuju Tier 3 — Elite". */
  progressLabel: string;
  isMaxTier: boolean;
}

export function resolveActiveTier(
  revenue: number,
  tiers: CommissionTier[],
): CommissionTier | null {
  const sorted = [...tiers].sort((a, b) => a.minRevenue - b.minRevenue);

  let active: CommissionTier | null = null;

  for (const tier of sorted) {
    if (revenue >= tier.minRevenue) {
      active = tier;
    }
  }

  return active ?? sorted[0] ?? null;
}

export function resolveNextTier(
  activeTier: CommissionTier | null,
  tiers: CommissionTier[],
): CommissionTier | null {
  if (!activeTier) return null;

  const sorted = [...tiers].sort((a, b) => a.minRevenue - b.minRevenue);
  const index = sorted.findIndex((tier) => tier.id === activeTier.id);

  if (index === -1 || index === sorted.length - 1) return null;

  return sorted[index + 1] ?? null;
}

export function computeCommissionProgress(input: {
  revenue: number;
  commission: number;
  transactions: number;
  services: number;
  averageRating?: number | null;
  tiers: CommissionTier[];
}): CommissionProgress {
  const activeTier = resolveActiveTier(input.revenue, input.tiers);
  const nextTier = resolveNextTier(activeTier, input.tiers);

  const milestone = nextTier
    ? nextTier.minRevenue
    : (activeTier?.maxRevenue ?? Math.max(input.revenue, 1));

  const bandStart = activeTier?.minRevenue ?? 0;
  const bandSize = Math.max(milestone - bandStart, 1);
  const bandProgress = ((input.revenue - bandStart) / bandSize) * 100;
  const progressPercent = nextTier
    ? Math.min(100, Math.max(0, Math.round(bandProgress)))
    : 100;

  const remainingToNext = nextTier
    ? Math.max(0, nextTier.minRevenue - input.revenue)
    : 0;

  return {
    revenue: input.revenue,
    commission: input.commission,
    transactions: input.transactions,
    services: input.services,
    averageRating: input.averageRating ?? null,
    activeTier,
    nextTier,
    milestone,
    progressPercent,
    remainingToNext,
    bonusOnReach: nextTier?.bonusAmount ?? 0,
    progressLabel: nextTier
      ? `${progressPercent}% menuju ${nextTier.name}`
      : `Tier tertinggi tercapai (${activeTier?.name ?? "—"})`,
    isMaxTier: nextTier === null,
  };
}

/** "September 2026" for the tracker header; re-exported for convenience. */
export function currentMonthLabel(reference: Date = new Date()): string {
  return monthLabelOf(reference);
}

/** Buckets per-transaction revenue rows into a per-day series for the chart. */
export function buildDailySeries(
  rows: { createdAt: string; revenue: number }[],
  reference: Date = new Date(),
): { date: string; revenue: number }[] {
  const year = reference.getFullYear();
  const month = reference.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const buckets = new Map<string, number>();

  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = `${year}-${`${month + 1}`.padStart(2, "0")}-${`${day}`.padStart(2, "0")}`;
    buckets.set(key, 0);
  }

  for (const row of rows) {
    const key = localDayKey(row.createdAt);

    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + row.revenue);
    }
  }

  return [...buckets.entries()].map(([date, revenue]) => ({
    date,
    revenue: Math.round(revenue),
  }));
}

/** Mirrors the tiers seeded by `supabase/seed.sql` for demo mode. */
export const DEMO_COMMISSION_TIERS: CommissionTier[] = [
  {
    id: "tier-1",
    name: "Tier 1 — Starter",
    minRevenue: 0,
    maxRevenue: 15000000,
    commissionPercentage: 10,
    bonusAmount: 0,
  },
  {
    id: "tier-2",
    name: "Tier 2 — Growth",
    minRevenue: 15000000,
    maxRevenue: 30000000,
    commissionPercentage: 12,
    bonusAmount: 250000,
  },
  {
    id: "tier-3",
    name: "Tier 3 — Elite",
    minRevenue: 30000000,
    maxRevenue: null,
    commissionPercentage: 15,
    bonusAmount: 750000,
  },
];
