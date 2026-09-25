/**
 * POS domain types.
 *
 * These are the shapes passed between the Dexie store, the UI and the sync
 * engine. They are intentionally storage-agnostic: the same `PosProduct` is
 * produced by the Supabase catalogue query and by the demo fixtures.
 */

export type PaymentMethod = "CASH" | "QRIS" | "EDC" | "SPLIT";

/** Any method that can appear inside a split tender. */
export type TenderMethod = Exclude<PaymentMethod, "SPLIT">;

export type PosProductType = "SERVICE" | "RETAIL" | "CONSUMABLE";

export interface PosCategory {
  id: string;
  name: string;
}

export interface PosProduct {
  id: string;
  sku: string;
  name: string;
  categoryId: string | null;
  categoryName: string;
  type: PosProductType;
  costPrice: number;
  retailPrice: number;
  /** Percentage of the line price paid out to the assigned barber. */
  commissionRate: number;
  durationMinutes: number;
  /** Branch stock, or null for services. */
  stockQty: number | null;
  isActive: boolean;
}

export interface PosBarber {
  id: string;
  name: string;
  specialty: string;
}

export interface CartLine {
  lineId: string;
  productId: string;
  name: string;
  sku: string;
  type: PosProductType;
  price: number;
  quantity: number;
  commissionRate: number;
  barberId: string | null;
  barberName: string | null;
}

export interface PaymentSplit {
  method: TenderMethod;
  amount: number;
  referenceNo?: string;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  discountPercent: number;
  promoCode: string | null;
  promoLabel: string | null;
  taxAmount: number;
  total: number;
  commissionTotal: number;
}

export interface PromoRule {
  code: string;
  label: string;
  description: string;
  percent: number;
  /** Which lines the discount base is drawn from. */
  scope: "ALL" | "SERVICE";
  minSubtotal: number;
  minRetailItems?: number;
  /** Local opening hour window, inclusive start, exclusive end. */
  window?: { startHour: number; endHour: number };
}

export interface LocalTransactionItem {
  productId: string;
  name: string;
  sku: string;
  barberId: string | null;
  barberName: string | null;
  price: number;
  quantity: number;
  commissionAmount: number;
  isService: boolean;
}

export type LocalTransactionStatus = "COMPLETED" | "VOID" | "REFUNDED";

export interface LocalTransaction {
  /** Client-generated GUID — the idempotency key for offline sync. */
  offlineGuid: string;
  branchId: string;
  branchName: string;
  cashierId: string;
  cashierName: string;
  customerName: string | null;
  customerPhone: string | null;
  items: LocalTransactionItem[];
  subtotalAmount: number;
  taxAmount: number;
  discountAmount: number;
  discountPercent: number;
  promoCode: string | null;
  totalAmount: number;
  finalAmount: number;
  payments: PaymentSplit[];
  paymentMethod: PaymentMethod;
  status: LocalTransactionStatus;
  /** 0 = pending upload, 1 = stored in Supabase. */
  synced: 0 | 1;
  syncAttempts: number;
  syncError: string | null;
  invoiceNumber: string | null;
  serverId: string | null;
  approvedByManagerId: string | null;
  approvedByManagerName: string | null;
  voidReason: string | null;
  createdAt: string;
}

export interface SyncStateRow {
  key: string;
  value: string;
  updatedAt: string;
}

export interface ManagerAuthorization {
  managerId: string;
  managerName: string;
  role: string;
  action: string;
  /** Demo mode only: the PIN could not be verified server-side. */
  isDemo: boolean;
  authorizedAt: string;
}

export interface SyncOutcome {
  attempted: number;
  uploaded: number;
  skipped: boolean;
  message: string;
}

export interface ScannerLookup {
  open: boolean;
  value: string;
}
