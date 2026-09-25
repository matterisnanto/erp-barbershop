import Dexie, { type Table } from "dexie";

import type {
  LocalTransaction,
  PosCategory,
  PosProduct,
  SyncStateRow,
} from "@/lib/pos/types";

/**
 * Local-first store for the POS.
 *
 * `offlineTransactions` is keyed by the client-generated `offlineGuid`, which
 * is also the `transactions.offline_id` unique key in Postgres — that is what
 * makes replaying the queue idempotent instead of duplicating sales.
 *
 * Note on indexes: IndexedDB cannot index booleans, so `isActive` is filtered
 * in memory rather than indexed.
 */
export class BarberXLocalDB extends Dexie {
  products!: Table<PosProduct, string>;
  categories!: Table<PosCategory, string>;
  offlineTransactions!: Table<LocalTransaction, string>;
  syncState!: Table<SyncStateRow, string>;

  constructor() {
    super("BarberXLocalDB");

    this.version(1).stores({
      products: "id, sku, categoryId, type",
      categories: "id, name",
      offlineTransactions: "offlineGuid, synced, branchId, createdAt, status",
      syncState: "key",
    });
  }
}

let instance: BarberXLocalDB | null = null;

export function isLocalDbAvailable(): boolean {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

/**
 * Lazily opens the database so importing this module during SSR (where
 * IndexedDB does not exist) is harmless.
 */
export function getLocalDb(): BarberXLocalDB {
  if (!isLocalDbAvailable()) {
    throw new Error(
      "Penyimpanan lokal (IndexedDB) hanya tersedia di browser.",
    );
  }

  if (!instance) {
    instance = new BarberXLocalDB();
  }

  return instance;
}

export function newOfflineGuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `guid-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export function todayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}
