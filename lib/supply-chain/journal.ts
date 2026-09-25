import type {
  JournalLine,
  JournalPreview,
  PurchaseReturnLine,
} from "@/lib/supply-chain/types";

/**
 * The accounting rules behind an approved purchase return.
 *
 * This is a faithful preview of what `apply_purchase_return_effects()` posts in
 * Postgres, not a separate calculation: the account codes, the split between
 * the two inventory accounts and the "credit the payable" direction all come
 * from that trigger. Showing it before approval is the point — a manager should
 * see the entry they are about to create.
 *
 * Return to vendor:
 *   Debit  Utang Usaha            (2-1000)   liability down
 *   Credit Persediaan Retail      (1-1300)   retail goods left the warehouse
 *   Credit Persediaan Consumable  (1-1310)   consumables left the warehouse
 */

export const ACCOUNT_PAYABLE = {
  code: "2-1000",
  name: "Utang Usaha",
} as const;

export const ACCOUNT_INVENTORY_RETAIL = {
  code: "1-1300",
  name: "Persediaan Barang Retail",
} as const;

export const ACCOUNT_INVENTORY_CONSUMABLE = {
  code: "1-1310",
  name: "Persediaan Consumable",
} as const;

export interface ReturnJournalInput {
  returnNumber: string;
  debitNoteNumber: string | null;
  lines: PurchaseReturnLine[];
}

/**
 * Builds the double entry for an RTV.
 *
 * Consumables credit their own account: both are inventory, but lumping them
 * together would misstate two balances at once, and the DB trigger splits them
 * for the same reason.
 */
export function buildReturnJournalPreview(
  input: ReturnJournalInput,
): JournalPreview {
  const retailTotal = input.lines
    .filter((line) => !isConsumable(line.productName, line.sku))
    .reduce((sum, line) => sum + line.totalCost, 0);

  const consumableTotal = input.lines
    .filter((line) => isConsumable(line.productName, line.sku))
    .reduce((sum, line) => sum + line.totalCost, 0);

  const total = Math.round(retailTotal + consumableTotal);

  // Annotated: the `as const` account objects would otherwise narrow the array
  // element type to the payable account and reject the credit lines below.
  const lines: JournalLine[] = [
    {
      accountCode: ACCOUNT_PAYABLE.code,
      accountName: ACCOUNT_PAYABLE.name,
      debit: total,
      credit: 0,
    },
  ];

  if (retailTotal > 0) {
    lines.push({
      accountCode: ACCOUNT_INVENTORY_RETAIL.code,
      accountName: ACCOUNT_INVENTORY_RETAIL.name,
      debit: 0,
      credit: Math.round(retailTotal),
    });
  }

  if (consumableTotal > 0) {
    lines.push({
      accountCode: ACCOUNT_INVENTORY_CONSUMABLE.code,
      accountName: ACCOUNT_INVENTORY_CONSUMABLE.name,
      debit: 0,
      credit: Math.round(consumableTotal),
    });
  }

  const totalDebit = lines.reduce((sum, line) => sum + line.debit, 0);
  const totalCredit = lines.reduce((sum, line) => sum + line.credit, 0);

  return {
    description: `Retur pembelian ${input.returnNumber} ke vendor`,
    reference: input.debitNoteNumber ?? input.returnNumber,
    source: "PURCHASE_RETURN",
    lines,
    totalDebit,
    totalCredit,
    isBalanced: totalDebit === totalCredit && totalDebit > 0,
  };
}

/**
 * The preview has only the product name and SKU to go on, because the UI shows
 * it before it re-reads the product row. Consumables are recognisable by their
 * `CSM-` SKU prefix in the seeded catalogue; the DB uses `products.type`, which
 * is authoritative and takes over at approval time.
 */
function isConsumable(productName: string, sku: string): boolean {
  return (
    sku.toUpperCase().startsWith("CSM-") ||
    /consumable|shampoo refill|blade|bahan/i.test(productName)
  );
}
