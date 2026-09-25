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

/**
 * Queriers guard on `isLocalDbAvailable()` so a server render (where
 * IndexedDB does not exist) returns the default instead of throwing.
 */

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
}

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
 * Keeps the local catalogue fresh and flushes the sale queue when connectivity
 * returns. The service worker cannot reach Dexie's queue without duplicating
 * this logic, so it pings the page instead (see `public/sw.js`).
 */
export function useOfflineSync({
  branchId,
  enabled = true,
}: {
  branchId: string;
  enabled?: boolean;
}): OfflineSyncState {
  const isOnline = useOnlineStatus();
  const pendingCount = usePendingCount();
  const [isSyncing, setIsSyncing] = useState(false);
  const [catalogSize, setCatalogSize] = useState(0);
  const [lastMessage, setLastMessage] = useState(
    "Transaksi tersimpan lokal lebih dulu, lalu diunggah otomatis.",
  );
  const wasOnline = useRef(isOnline);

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

  // Boot / branch switch.
  useEffect(() => {
    if (!enabled || !branchId) return;

    void syncNow(true);
  }, [branchId, enabled, syncNow]);

  // Connectivity restored.
  useEffect(() => {
    if (!wasOnline.current && isOnline) {
      void syncNow(false);
    }

    wasOnline.current = isOnline;
  }, [isOnline, syncNow]);

  // Periodic retry while work is outstanding.
  useEffect(() => {
    if (!enabled) return;

    const timer = window.setInterval(() => {
      if (isOnline && pendingCount > 0) {
        void syncNow(false);
      }
    }, 45000);

    return () => window.clearInterval(timer);
  }, [enabled, isOnline, pendingCount, syncNow]);

  // Background Sync wake-up from the service worker.
  useEffect(() => {
    if (!enabled || typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      const payload = event.data as { type?: string } | null;

      if (payload?.type === "BARBERX_SYNC") {
        void syncNow(false);
      }
    };

    navigator.serviceWorker.addEventListener("message", handleMessage);

    return () =>
      navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [enabled, syncNow]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    catalogSize,
    lastMessage,
    syncNow,
  };
}
