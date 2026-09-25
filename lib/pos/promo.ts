import { lineGross } from "@/lib/pos/pricing";
import type { CartLine, PromoRule } from "@/lib/pos/types";

/**
 * Happy-hour style promo engine.
 *
 * Phase 3 keeps the rules declarative and time-based so the cashier sees the
 * same eligible promos the dashboard would compute. Phase 7 (CRM) will add
 * membership/happy-hour rows from the database — the evaluation below already
 * takes an injectable rule list for that.
 */
export const PROMO_RULES: PromoRule[] = [
  {
    code: "HAPPY_HOUR_15",
    label: "Happy Hour 15%",
    description: "Diskon 15% untuk semua layanan, Senin–Jumat pukul 14.00–17.00.",
    percent: 15,
    scope: "SERVICE",
    minSubtotal: 40000,
    window: { startHour: 14, endHour: 17 },
  },
  {
    code: "EARLY_BIRD_10",
    label: "Early Bird 10%",
    description: "Diskon 10% untuk layanan sebelum pukul 11.00.",
    percent: 10,
    scope: "SERVICE",
    minSubtotal: 0,
    window: { startHour: 0, endHour: 11 },
  },
  {
    code: "RETAIL_BUNDLE_5",
    label: "Bundle Retail 5%",
    description: "Diskon 5% untuk pembelian minimal 2 produk retail.",
    percent: 5,
    scope: "ALL",
    minSubtotal: 0,
    minRetailItems: 2,
  },
];

export interface EligiblePromo {
  rule: PromoRule;
  /** Discount base this rule would apply to. */
  base: number;
  estimatedDiscount: number;
}

function isRuleActiveNow(rule: PromoRule, hour: number): boolean {
  if (!rule.window) return true;

  return hour >= rule.window.startHour && hour < rule.window.endHour;
}

function ruleBase(rule: PromoRule, lines: CartLine[]): number {
  return lines
    .filter((line) => (rule.scope === "SERVICE" ? line.type === "SERVICE" : true))
    .reduce((sum, line) => sum + lineGross(line), 0);
}

/** All promos the current cart qualifies for, best first. */
export function evaluatePromos(
  lines: CartLine[],
  now: Date = new Date(),
  rules: PromoRule[] = PROMO_RULES,
): EligiblePromo[] {
  if (lines.length === 0) return [];

  const hour = now.getHours();

  return rules
    .filter((rule) => isRuleActiveNow(rule, hour))
    .map((rule) => {
      const base = ruleBase(rule, lines);
      const retailItems = lines.filter((line) => line.type === "RETAIL").length;

      return { rule, base, retailItems };
    })
    .filter(({ rule, base, retailItems }) => {
      if (base < rule.minSubtotal) return false;
      if (rule.minRetailItems && retailItems < rule.minRetailItems) return false;
      if (base <= 0) return false;

      return true;
    })
    .map(({ rule, base }) => ({
      rule,
      base,
      estimatedDiscount: Math.round((base * rule.percent) / 100),
    }))
    .sort((a, b) => b.estimatedDiscount - a.estimatedDiscount);
}

/** The best single promo for the current cart, or null. */
export function resolveBestPromo(
  lines: CartLine[],
  now: Date = new Date(),
): EligiblePromo | null {
  return evaluatePromos(lines, now)[0] ?? null;
}
