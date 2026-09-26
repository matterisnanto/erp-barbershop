/**
 * CRM business rules: tier thresholds, loyalty point calculations,
 * membership auto-deduction logic, and Happy Hour promo evaluation.
 */

import type {
  CustomerTier,
  HappyHourPromo,
  MembershipPeriod,
  POSDiscountResult,
} from "@/lib/crm/types";

/** Star rating type for escalation rules. */
type StarRating = 1 | 2 | 3 | 4 | 5;

// ── Tier Thresholds ────────────────────────────────────────────────────────

export const TIER_THRESHOLDS: Record<CustomerTier, { label: string; minPoints: number; minVisits: number; color: string }> = {
  BRONZE: { label: "Bronze", minPoints: 0, minVisits: 0, color: "warning" },
  SILVER: { label: "Silver", minPoints: 500, minVisits: 10, color: "glass" },
  GOLD: { label: "Gold", minPoints: 2000, minVisits: 30, color: "cyan" },
  PLATINUM: { label: "Platinum", minPoints: 5000, minVisits: 60, color: "success" },
};

export function computeTier(points: number, visits: number): CustomerTier {
  if (points >= 5000 && visits >= 60) return "PLATINUM";
  if (points >= 2000 && visits >= 30) return "GOLD";
  if (points >= 500 && visits >= 10) return "SILVER";
  return "BRONZE";
}

// ── Loyalty Points ─────────────────────────────────────────────────────────

/** Points earned per Rp10,000 spent. */
export const POINTS_PER_SPEND_UNIT = 5;

/** Points earned per visit. */
export const POINTS_PER_VISIT = 10;

/** Points from a referral bonus. */
export const REFERRAL_BONUS = 50;

/** Points needed to redeem Rp1,000 discount. */
export const REDEMPTION_RATE = 100;

/** Calculate points from a spend amount. */
export function pointsFromSpend(amountSpent: number): number {
  return Math.floor(amountSpent / 10_000) * POINTS_PER_SPEND_UNIT;
}

// ── Membership Session Auto-Deduction ──────────────────────────────────────

/**
 * Attempt to deduct one session from a member's subscription.
 * Returns the discount result including the updated quota.
 */
export function deductMembershipSession(
  subscription: { sessionsRemaining: number; packageName: string },
  originalPrice: number,
): POSDiscountResult {
  if (subscription.sessionsRemaining <= 0) {
    return {
      type: "NONE",
      description: "Kuota pangkas habis",
      discountPercent: 0,
      discountAmount: 0,
      newQuotaRemaining: 0,
    };
  }

  return {
    type: "MEMBERSHIP",
    description: `Pangkas gratis via ${subscription.packageName}`,
    discountPercent: 100,
    discountAmount: originalPrice,
    newQuotaRemaining: subscription.sessionsRemaining - 1,
  };
}

// ── Happy Hour Evaluation ──────────────────────────────────────────────────

/** Check if a promo is currently active based on current time & day. */
export function isHappyHourActive(promo: HappyHourPromo, now: Date): boolean {
  if (!promo.isActive) return false;

  const dayMap: Record<string, string> = {
    0: "SUN", 1: "MON", 2: "TUE", 3: "WED", 4: "THU", 5: "FRI", 6: "SAT",
  };
  const currentDay = dayMap[now.getDay()];
  if (promo.days.length > 0 && !promo.days.includes(currentDay as HappyHourPromo["days"][number])) {
    return false;
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [startH, startM] = promo.startTime.split(":").map(Number);
  const [endH, endM] = promo.endTime.split(":").map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
}

// ── Escalation Rules ───────────────────────────────────────────────────────

export const ESCALATION_THRESHOLD: StarRating = 3; // Rating < 3 triggers escalation

export function shouldEscalate(rating: StarRating): boolean {
  return rating < ESCALATION_THRESHOLD;
}

export function severityFromRating(rating: StarRating): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  if (rating === 1) return "CRITICAL";
  if (rating === 2) return "HIGH";
  return "MEDIUM";
}

// ── Membership Period Helpers ──────────────────────────────────────────────

export const PERIOD_META: Record<MembershipPeriod, { label: string; months: number }> = {
  MONTHLY: { label: "Bulanan", months: 1 },
  QUARTERLY: { label: "3 Bulanan", months: 3 },
  YEARLY: { label: "Tahunan", months: 12 },
};
