/**
 * Finance & Accounting domain types.
 *
 * Mirrors an Odoo/Accurate-style Chart of Accounts with double-entry
 * journaling. Every POS transaction, PO receipt, RTV return, and payroll
 * run posts an automatic journal entry so the books stay balanced.
 */

// ── Chart of Accounts ────────────────────────────────────────────────────────

export type AccountType =
  | "ASSET"
  | "LIABILITY"
  | "EQUITY"
  | "REVENUE"
  | "COGS"
  | "EXPENSE";

export type AccountSubType =
  | "CURRENT_ASSET"
  | "FIXED_ASSET"
  | "ACCUM_DEPRECIATION"
  | "CURRENT_LIABILITY"
  | "LONG_TERM_LIABILITY"
  | "EQUITY"
  | "INCOME"
  | "COST_OF_SALES"
  | "OPERATING_EXPENSE"
  | "OTHER_EXPENSE";

export interface CoAItem {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  subType: AccountSubType;
  parentId: string | null;
  /** Running balance computed by the database trigger. */
  balance: number;
  isActive: boolean;
  /** Only balance-sheet accounts carry forward to the next period. */
  isBalanceSheet: boolean;
}

// ── Journal Entries ──────────────────────────────────────────────────────────

export type JournalSource =
  | "POS_SALE"
  | "POS_VOID"
  | "POS_REFUND"
  | "PURCHASE_ORDER"
  | "PURCHASE_RETURN"
  | "PAYROLL"
  | "ASSET_PURCHASE"
  | "ASSET_DEPRECIATION"
  | "MANUAL";

export type JournalStatus = "DRAFT" | "POSTED" | "REVERSED";

export interface JournalLine {
  id: string;
  journalEntryId: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description: string | null;
}

export interface JournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  source: JournalSource;
  status: JournalStatus;
  description: string;
  reference: string | null;
  branchId: string;
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  createdBy: string;
  lines: JournalLine[];
}

// ── Financial Reports ────────────────────────────────────────────────────────

export interface PLLine {
  accountCode: string;
  accountName: string;
  amount: number;
}

export interface PLSection {
  title: string;
  lines: PLLine[];
  subtotal: number;
}

export interface ProfitLossReport {
  period: string;
  revenue: PLSection;
  cogs: PLSection;
  grossProfit: number;
  grossMargin: number;
  opex: PLSection;
  operatingProfit: number;
  netProfit: number;
  netMargin: number;
}

export interface BalanceSheetItem {
  accountCode: string;
  accountName: string;
  amount: number;
}

export interface BalanceSheetSection {
  title: string;
  items: BalanceSheetItem[];
  subtotal: number;
}

export interface BalanceSheetReport {
  asOf: string;
  assets: BalanceSheetSection[];
  totalAssets: number;
  liabilities: BalanceSheetSection[];
  totalLiabilities: number;
  equity: BalanceSheetSection[];
  totalEquity: number;
  isBalanced: boolean;
}

export interface CashFlowLine {
  label: string;
  amount: number;
}

export interface CashFlowSection {
  title: string;
  lines: CashFlowLine[];
  subtotal: number;
}

export interface CashFlowReport {
  period: string;
  operating: CashFlowSection;
  investing: CashFlowSection;
  financing: CashFlowSection;
  netCashFlow: number;
  beginningBalance: number;
  endingBalance: number;
}

export interface OpExLine {
  accountCode: string;
  accountName: string;
  amount: number;
  budget: number;
  variance: number;
  variancePercent: number;
}

export interface OpExReport {
  period: string;
  lines: OpExLine[];
  totalActual: number;
  totalBudget: number;
  totalVariance: number;
}

/** Summary KPI shown on the finance dashboard. */
export interface FinanceKpi {
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  hint: string;
}
