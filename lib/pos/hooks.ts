"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";

import { getLocalDb, isLocalDbAvailable } from "@/lib/pos/dexie/db";
import {
  countPendingTransactions,
  ensureCatalogSeeded,
  listTransactionsForDay,
} from "@/lib/pos/dexie/repository";
import { runOfflineSync } from "@/lib/pos/sync";
import type {
  LocalTransaction,
  PosCategory,
  PosProduct,
} from "@/lib/pos/types";
import { useOnlineStatus, useSyncTrigger } from "@/lib/pwa/use-sync-trigger";

export { useOnlineStatus };

/**
 * Queriers guard on `isLocalDbAvailable()` so a server render (where
 * IndexedDB does not exist) returns the default instead of throwing.
 */

export function useCatalogProducts(): PosProduct[] {
  return useLiveQuery(
    async () => {
      if (!isLocalDbAvailable()) return [];

      const products = await getLocalDb().products.toArray();

      return products.filter((product) => product.isActive);
    },
    [],
    [] as PosProduct[],
  );
}

export function useCatalogCategories(): PosCategory[] {
  return useLiveQuery(
    async () => {
      if (!isLocalDbAvailable()) return [];

      return getLocalDb().categories.orderBy("name").toArray();
    },
    [],
    [] as PosCategory[],
  );
}

export function usePendingCount(): number {
  return useLiveQuery(
    async () => (isLocalDbAvailable() ? countPendingTransactions() : 0),
    [],
    0,
  );
}

export function useDayTransactions(branchId: string): LocalTransaction[] {
  return useLiveQuery(
    async () => {
      if (!isLocalDbAvailable() || !branchId) return [];

      return listTransactionsForDay(branchId);
    },
    [branchId],
    [] as LocalTransaction[],
  );
}

export interface OfflineSyncState {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  catalogSize: number;
  lastMessage: string;
  syncNow: (forceCatalog?: boolean) => Promise<void>;
}

/**
 * Keeps the local catalogue fresh and flushes the sale queue. Triggers live in
 * `useSyncTrigger` so the POS and HRM share identical sync semantics.
 */
export function useOfflineSync({
  branchId,
  enabled = true,
}: {
  branchId: string;
  enabled?: boolean;
}): OfflineSyncState {
  const pendingCount = usePendingCount();
  const [isSyncing, setIsSyncing] = useState(false);
  const [catalogSize, setCatalogSize] = useState(0);
  const [lastMessage, setLastMessage] = useState(
    "Transaksi tersimpan lokal lebih dulu, lalu diunggah otomatis.",
  );
  const lastBranchRef = useRef(branchId);

  const syncNow = useCallback(
    async (forceCatalog = false) => {
      if (!enabled || !branchId || !isLocalDbAvailable()) return;

      setIsSyncing(true);

      try {
        const result = await runOfflineSync(branchId, { forceCatalog });

        if (result.catalog.updated > 0) {
          setCatalogSize(result.catalog.updated);
        }

        setLastMessage(result.transactions.message);
      } finally {
        setIsSyncing(false);
      }
    },
    [branchId, enabled],
  );

  // First run: make sure the POS has a catalogue even with no backend.
  useEffect(() => {
    if (!enabled || !isLocalDbAvailable()) return;

    let cancelled = false;

    void ensureCatalogSeeded().then((seeded) => {
      if (cancelled || !seeded) return;

      setLastMessage("Katalog demo dimuat ke perangkat.");
    });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  // Switching branch invalidates per-branch stock, so refresh the catalogue.
  useEffect(() => {
    if (lastBranchRef.current === branchId) return;

    lastBranchRef.current = branchId;
    void syncNow(true);
  }, [branchId, syncNow]);

  const isOnline = useSyncTrigger({
    enabled: enabled && branchId.length > 0,
    hasPendingWork: pendingCount > 0,
    onSync: (reason) => syncNow(reason === "boot"),
  });

  return {
    isOnline,
    pendingCount,
    isSyncing,
    catalogSize,
    lastMessage,
    syncNow,
  };
}
