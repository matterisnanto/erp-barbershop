import type {
  AccountType,
  CoAItem,
  JournalSource,
} from "@/lib/finance/types";

export const ACCOUNT_TYPE_META: Record<AccountType, { label: string; variant: string }> = {
  ASSET: { label: "Aset", variant: "cyan" },
  LIABILITY: { label: "Kewajiban", variant: "warning" },
  EQUITY: { label: "Ekuitas", variant: "glass" },
  REVENUE: { label: "Pendapatan", variant: "success" },
  COGS: { label: "HPP", variant: "danger" },
  EXPENSE: { label: "Beban", variant: "danger" },
};

export const JOURNAL_SOURCE_META: Record<JournalSource, { label: string; description: string }> = {
  POS_SALE: { label: "Penjualan Kasir", description: "Jurnal otomatis dari transaksi POS" },
  POS_VOID: { label: "Void Kasir", description: "Pembatalan transaksi POS" },
  POS_REFUND: { label: "Refund Kasir", description: "Pengembalian dana ke pelanggan" },
  PURCHASE_ORDER: { label: "Penerimaan PO", description: "Jurnal saat barang diterima dari supplier" },
  PURCHASE_RETURN: { label: "Retur Pembelian", description: "Jurnal retur ke vendor (Debit Utang, Kredit Persediaan)" },
  PAYROLL: { label: "Payroll", description: "Jurnal gaji & komisi barber" },
  ASSET_PURCHASE: { label: "Pembelian Aset", description: "Jurnal pengadaan aset tetap" },
  ASSET_DEPRECIATION: { label: "Penyusutan Aset", description: "Jurnal penyusutan bulanan garis lurus" },
  MANUAL: { label: "Manual", description: "Jurnal entri manual oleh user" },
};

/** Accounts receivable and payable are balance sheet accounts. */
export function isBalanceSheetAccount(account: CoAItem): boolean {
  return account.isBalanceSheet;
}

/** Group CoA items by their type for the tree view. */
export function groupCoAByType(accounts: CoAItem[]): Map<AccountType, CoAItem[]> {
  const groups = new Map<AccountType, CoAItem[]>();

  for (const account of accounts) {
    const existing = groups.get(account.type) ?? [];
    existing.push(account);
    groups.set(account.type, existing);
  }

  return groups;
}

/** Filter active accounts only. */
export function filterActiveAccounts(accounts: CoAItem[]): CoAItem[] {
  return accounts.filter((account) => account.isActive);
}

/** Compute the net income = revenue - COGS - expenses. */
export function computeNetIncome(accounts: CoAItem[]): number {
  let revenue = 0;
  let cogs = 0;
  let expenses = 0;

  for (const account of accounts) {
    switch (account.type) {
      case "REVENUE":
        revenue += account.balance;
        break;
      case "COGS":
        cogs += account.balance;
        break;
      case "EXPENSE":
        expenses += account.balance;
        break;
    }
  }

  return revenue - cogs - expenses;
}
