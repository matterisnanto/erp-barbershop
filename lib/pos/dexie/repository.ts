import { getLocalDb, todayKey } from "@/lib/pos/dexie/db";
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from "@/lib/pos/demo-catalog";
import type {
  LocalTransaction,
  LocalTransactionStatus,
  PaymentSplit,
  PosCategory,
  PosProduct,
  SyncStateRow,
  TenderMethod,
} from "@/lib/pos/types";

/**
 * Every function here touches IndexedDB and must run in the browser (event
 * handlers / effects), never during SSR.
 */

const CATALOG_SEEDED_KEY = "catalog_seeded";
const CATALOG_SYNCED_AT_KEY = "catalog_synced_at";
const CATALOG_BRANCH_KEY = "catalog_branch_id";

export async function getSyncState(key: string): Promise<string | null> {
  const row = await getLocalDb().syncState.get(key);

  return row?.value ?? null;
}

export async function setSyncState(key: string, value: string): Promise<void> {
  const row: SyncStateRow = { key, value, updatedAt: new Date().toISOString() };

  await getLocalDb().syncState.put(row);
}

export async function getCatalogMeta(): Promise<{
  seeded: boolean;
  syncedAt: string | null;
  branchId: string | null;
}> {
  const [seeded, syncedAt, branchId] = await Promise.all([
    getSyncState(CATALOG_SEEDED_KEY),
    getSyncState(CATALOG_SYNCED_AT_KEY),
    getSyncState(CATALOG_BRANCH_KEY),
  ]);

  return { seeded: seeded === "1", syncedAt, branchId };
}

export async function markCatalogSynced(branchId: string): Promise<void> {
  await Promise.all([
    setSyncState(CATALOG_SYNCED_AT_KEY, new Date().toISOString()),
    setSyncState(CATALOG_BRANCH_KEY, branchId),
  ]);
}

/** Writes the offline-catalogue rows in one transaction (clear + bulkPut). */
export async function replaceCatalog(
  categories: PosCategory[],
  products: PosProduct[],
): Promise<void> {
  const db = getLocalDb();

  await db.transaction("rw", db.categories, db.products, async () => {
    await db.categories.clear();
    await db.products.clear();
    await db.categories.bulkPut(categories);
    await db.products.bulkPut(products);
  });

  await setSyncState(CATALOG_SEEDED_KEY, "1");
}

export async function countProducts(): Promise<number> {
  return getLocalDb().products.count();
}

/** First-run seed so the POS is usable with zero backend. */
export async function ensureCatalogSeeded(): Promise<boolean> {
  const existing = await countProducts();

  if (existing > 0) return false;

  await replaceCatalog(DEMO_CATEGORIES, DEMO_PRODUCTS);

  return true;
}

// ── Offline transaction queue ────────────────────────────────────────────────

export async function enqueueTransaction(
  transaction: LocalTransaction,
): Promise<void> {
  await getLocalDb().offlineTransactions.put(transaction);
}

export async function listPendingTransactions(
  limit = 25,
): Promise<LocalTransaction[]> {
  return getLocalDb()
    .offlineTransactions.where("synced")
    .equals(0)
    .limit(limit)
    .toArray();
}

export async function countPendingTransactions(): Promise<number> {
  return getLocalDb().offlineTransactions.where("synced").equals(0).count();
}

export async function getTransaction(
  offlineGuid: string,
): Promise<LocalTransaction | undefined> {
  return getLocalDb().offlineTransactions.get(offlineGuid);
}

/** Marks a queued sale as uploaded, storing the server id + receipt number. */
export async function markTransactionSynced(
  offlineGuid: string,
  patch: { serverId: string; invoiceNumber: string | null },
): Promise<void> {
  await getLocalDb().offlineTransactions.update(offlineGuid, {
    synced: 1,
    serverId: patch.serverId,
    invoiceNumber: patch.invoiceNumber,
    syncError: null,
  });
}

export async function markTransactionError(
  offlineGuid: string,
  message: string,
): Promise<void> {
  const db = getLocalDb();
  const existing = await db.offlineTransactions.get(offlineGuid);

  await db.offlineTransactions.update(offlineGuid, {
    syncAttempts: (existing?.syncAttempts ?? 0) + 1,
    syncError: message.slice(0, 300),
  });
}

export async function updateLocalTransactionStatus(
  offlineGuid: string,
  status: LocalTransactionStatus,
  voidReason: string | null,
  manager?: { id: string; name: string },
): Promise<void> {
  await getLocalDb().offlineTransactions.update(offlineGuid, {
    status,
    voidReason,
    approvedByManagerId: manager?.id ?? null,
    approvedByManagerName: manager?.name ?? null,
  });
}

export async function listTransactionsForDay(
  branchId: string,
  date: Date = new Date(),
): Promise<LocalTransaction[]> {
  const all = await getLocalDb()
    .offlineTransactions.where("branchId")
    .equals(branchId)
    .toArray();

  const key = todayKey(date);

  return all
    .filter((transaction) => todayKey(new Date(transaction.createdAt)) === key)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export interface DaySummary {
  dateKey: string;
  transactionCount: number;
  grossSales: number;
  cashSales: number;
  refundTotal: number;
  byMethod: Record<TenderMethod, number>;
}

const EMPTY_METHOD_TOTALS: Record<TenderMethod, number> = {
  CASH: 0,
  QRIS: 0,
  EDC: 0,
};

/**
 * Local roll-up used by the cash drawer handover screen when offline. Mirrors
 * what `public.daily_cash_expected()` returns once the sales are uploaded.
 */
export async function summarizeDay(
  branchId: string,
  date: Date = new Date(),
): Promise<DaySummary> {
  const transactions = await listTransactionsForDay(branchId, date);
  const byMethod: Record<TenderMethod, number> = { ...EMPTY_METHOD_TOTALS };

  let grossSales = 0;
  let refundTotal = 0;

  for (const transaction of transactions) {
    if (transaction.status === "VOID") continue;

    const sign = transaction.status === "REFUNDED" ? -1 : 1;

    if (transaction.status === "REFUNDED") {
      refundTotal += transaction.finalAmount;
    } else {
      grossSales += transaction.finalAmount;
    }

    for (const payment of transaction.payments as PaymentSplit[]) {
      byMethod[payment.method] = (byMethod[payment.method] ?? 0) + sign * payment.amount;
    }
  }

  return {
    dateKey: todayKey(date),
    transactionCount: transactions.filter((t) => t.status !== "VOID").length,
    grossSales: Math.round(grossSales),
    cashSales: Math.round(byMethod.CASH),
    refundTotal: Math.round(refundTotal),
    byMethod: {
      CASH: Math.round(byMethod.CASH),
      QRIS: Math.round(byMethod.QRIS),
      EDC: Math.round(byMethod.EDC),
    },
  };
}
