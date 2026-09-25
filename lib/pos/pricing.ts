import type {
  CartLine,
  CartTotals,
  LocalTransactionItem,
  PaymentSplit,
  PosProduct,
  TenderMethod,
} from "@/lib/pos/types";

/**
 * PB1 (Pajak Barang dan Jasa Tertentu) — the regional restaurant/barbershop
 * service tax. 10% is the common rate; change it in one place.
 */
export const PB1_TAX_RATE = 0.1;

/** Manual discounts above this ratio require manager PIN authorisation. */
export const MANUAL_DISCOUNT_LIMIT = 0.1;

/** Rupiah has no minor unit in practice — every total is a whole number. */
export function roundCurrency(value: number): number {
  return Math.round(value);
}

export function createLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `line-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function toCartLine(product: PosProduct): CartLine {
  return {
    lineId: createLineId(),
    productId: product.id,
    name: product.name,
    sku: product.sku,
    type: product.type,
    price: product.retailPrice,
    quantity: 1,
    commissionRate: product.commissionRate,
    barberId: null,
    barberName: null,
  };
}

/** Line revenue before discount. */
export function lineGross(line: CartLine): number {
  return line.price * line.quantity;
}

/** Barber commission for one line — consumables never earn commission. */
export function lineCommission(line: CartLine): number {
  if (!line.barberId || line.type === "CONSUMABLE") return 0;

  return roundCurrency((lineGross(line) * line.commissionRate) / 100);
}

export interface CartTotalsInput {
  lines: CartLine[];
  /** Promo discount in percent, already resolved by the promo engine. */
  promoPercent?: number;
  promoCode?: string | null;
  promoLabel?: string | null;
  /** Manual discount in percent. */
  manualDiscountPercent?: number;
  /** PB1 is applied to the taxable base (subtotal − discount). */
  taxEnabled?: boolean;
  taxRate?: number;
}

/**
 * Single source of truth for cart math, shared by the cart sidebar, the
 * checkout dialog and the receipt so the three can never disagree.
 */
export function computeCartTotals({
  lines,
  promoPercent = 0,
  promoCode = null,
  promoLabel = null,
  manualDiscountPercent = 0,
  taxEnabled = true,
  taxRate = PB1_TAX_RATE,
}: CartTotalsInput): CartTotals {
  const subtotal = roundCurrency(
    lines.reduce((sum, line) => sum + lineGross(line), 0),
  );

  const discountPercent = Math.min(
    100,
    Math.max(0, promoPercent) + Math.max(0, manualDiscountPercent),
  );

  const discountAmount = roundCurrency((subtotal * discountPercent) / 100);
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = taxEnabled ? roundCurrency(taxableBase * taxRate) : 0;

  const commissionTotal = roundCurrency(
    lines.reduce((sum, line) => sum + lineCommission(line), 0),
  );

  return {
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    discountAmount,
    discountPercent,
    promoCode,
    promoLabel,
    taxAmount,
    total: taxableBase + taxAmount,
    commissionTotal,
  };
}

/** True when a manual discount needs a manager PIN (strictly above 10%). */
export function requiresManagerAuthorization(
  subtotal: number,
  discountAmount: number,
): boolean {
  if (subtotal <= 0) return false;

  return discountAmount / subtotal > MANUAL_DISCOUNT_LIMIT;
}

export function splitsToPayments(
  splits: PaymentSplit[],
): PaymentSplit[] {
  return splits.filter((split) => split.amount > 0);
}

export function sumSplits(splits: PaymentSplit[]): number {
  return roundCurrency(splits.reduce((sum, split) => sum + split.amount, 0));
}

export interface SplitValidation {
  isBalanced: boolean;
  difference: number;
  message: string | null;
}

/** Split tenders must add up to the total exactly. */
export function validateSplits(
  splits: PaymentSplit[],
  total: number,
): SplitValidation {
  const paid = sumSplits(splits);
  const difference = roundCurrency(total - paid);

  if (difference === 0) {
    return { isBalanced: true, difference: 0, message: null };
  }

  if (difference > 0) {
    return {
      isBalanced: false,
      difference,
      message: `Kurang Rp ${difference.toLocaleString("id-ID")} dari total.`,
    };
  }

  return {
    isBalanced: false,
    difference,
    message: `Kelebihan Rp ${Math.abs(difference).toLocaleString("id-ID")} dari total.`,
  };
}

export function computeChange(paid: number, total: number): number {
  return Math.max(0, roundCurrency(paid - total));
}

export function toPaymentMethod(splits: PaymentSplit[]): "CASH" | "QRIS" | "EDC" | "SPLIT" {
  const methods = new Set<TenderMethod>(
    splitsToPayments(splits).map((split) => split.method),
  );

  if (methods.size === 0) return "CASH";
  if (methods.size === 1) return methods.values().next().value ?? "CASH";

  return "SPLIT";
}

export function toTransactionItems(lines: CartLine[]): LocalTransactionItem[] {
  return lines.map((line) => ({
    productId: line.productId,
    name: line.name,
    sku: line.sku,
    barberId: line.barberId,
    barberName: line.barberName,
    price: line.price,
    quantity: line.quantity,
    commissionAmount: lineCommission(line),
    isService: line.type === "SERVICE",
  }));
}

export interface CashReconciliation {
  openingAmount: number;
  expectedSalesCash: number;
  expectedDrawer: number;
  actualPhysicalAmount: number;
  discrepancyAmount: number;
  /** positive = surplus, negative = short, zero = balanced. */
  status: "BALANCED" | "SURPLUS" | "SHORTAGE";
}

/**
 * Cash drawer handover math: the drawer should hold the opening float plus
 * cash collected today; anything else is the cashier's discrepancy.
 */
export function computeReconciliation(input: {
  openingAmount: number;
  expectedSalesCash: number;
  actualPhysicalAmount: number;
}): CashReconciliation {
  const expectedDrawer = roundCurrency(
    input.openingAmount + input.expectedSalesCash,
  );
  const discrepancyAmount = roundCurrency(
    input.actualPhysicalAmount - expectedDrawer,
  );

  return {
    openingAmount: roundCurrency(input.openingAmount),
    expectedSalesCash: roundCurrency(input.expectedSalesCash),
    expectedDrawer,
    actualPhysicalAmount: roundCurrency(input.actualPhysicalAmount),
    discrepancyAmount,
    status:
      discrepancyAmount === 0
        ? "BALANCED"
        : discrepancyAmount > 0
          ? "SURPLUS"
          : "SHORTAGE",
  };
}

export function formatRupiahInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");

  return digits.length ? Number.parseInt(digits, 10) : 0;
}
