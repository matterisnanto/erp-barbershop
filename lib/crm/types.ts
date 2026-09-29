/**
 * CRM & Membership domain types.
 *
 * Customer database, loyalty points, monthly subscription packages,
 * and a Happy Hour promo engine that auto-applies discounts during
 * off-peak hours.
 */

// ── Customers ──────────────────────────────────────────────────────────────

export type CustomerTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";

export type Gender = "MALE" | "FEMALE" | "OTHER";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  gender: Gender;
  dateOfBirth: string | null;
  tier: CustomerTier;
  depositBalance: number;
  loyaltyPoints: number;
  totalVisits: number;
  totalSpent: number;
  lastVisitDate: string | null;
  registeredBranchId: string;
  registeredBranchName: string;
  registeredAt: string;
  isActive: boolean;
  notes: string | null;
}

// ── Loyalty Points ─────────────────────────────────────────────────────────

export type LoyaltySource = "VISIT" | "SPEND" | "REFERRAL" | "MEMBERSHIP_BONUS" | "REDEMPTION";

export interface LoyaltyTransaction {
  id: string;
  customerId: string;
  points: number;
  source: LoyaltySource;
  description: string;
  createdAt: string;
  /** Points after this transaction. */
  runningBalance: number;
}

// ── Membership Packages ────────────────────────────────────────────────────

export type MembershipPeriod = "MONTHLY" | "QUARTERLY" | "YEARLY";

export interface MembershipPackage {
  id: string;
  name: string;
  description: string;
  price: number;
  period: MembershipPeriod;
  /** Number of haircut sessions included in this period. */
  includedSessions: number;
  /** Discount percentage on retail products for members. */
  retailDiscountPercent: number;
  /** Bonus loyalty points on subscription purchase. */
  bonusPoints: number;
  isActive: boolean;
}

// ── Subscriptions ──────────────────────────────────────────────────────────

export type SubscriptionStatus = "ACTIVE" | "PAUSED" | "EXPIRED" | "CANCELLED";

export interface MembershipSubscription {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  packageId: string;
  packageName: string;
  status: SubscriptionStatus;
  startDate: string;
  expiryDate: string;
  sessionsUsed: number;
  sessionsRemaining: number;
  autoRenew: boolean;
  branchId: string;
  branchName: string;
}

// ── Happy Hour Promos ──────────────────────────────────────────────────────

export type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";

export interface HappyHourPromo {
  id: string;
  name: string;
  description: string;
  discountPercent: number;
  /** Time range start, format "HH:mm". */
  startTime: string;
  /** Time range end, format "HH:mm". */
  endTime: string;
  /** Which days this promo is active. Empty = every day. */
  days: DayOfWeek[];
  /** Applicable service categories. Empty = all services. */
  applicableServices: string[];
  isActive: boolean;
  branchId: string | null;
  /** How many times this promo has been used. */
  usageCount: number;
}

// ── Point Redemption Catalog ───────────────────────────────────────────────

export interface RedemptionCatalogItem {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  icon: string;
  isActive: boolean;
}

// ── POS Integration ────────────────────────────────────────────────────────

export interface POSDiscountResult {
  type: "HAPPY_HOUR" | "MEMBERSHIP" | "LOYALTY_REDEMPTION" | "NONE";
  description: string;
  discountPercent: number;
  discountAmount: number;
  newQuotaRemaining: number | null;
}

// ── Reports & KPIs ─────────────────────────────────────────────────────────

export interface CRMKpi {
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  hint: string;
}

export interface CustomerSummary {
  tier: CustomerTier;
  count: number;
  avgSpend: number;
  totalLoyaltyPoints: number;
}
