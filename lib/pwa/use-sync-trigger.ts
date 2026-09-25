"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Shared "when should we sync?" wiring used by every offline-first module
 * (POS sales, HRM queues).
 *
 * Four triggers, because no single one is reliable on its own:
 *   boot            — app opened, flush whatever survived the night
 *   online          — connectivity came back
 *   interval        — safety net while work is still queued
 *   service-worker  — Background Sync ping from the PWA worker
 */

export type SyncReason = "boot" | "online" | "interval" | "service-worker";

export interface SyncTriggerOptions {
  onSync: (reason: SyncReason) => void | Promise<void>;
  enabled?: boolean;
  /** The periodic tick only fires while there is something to send. */
  hasPendingWork?: boolean;
  intervalMs?: number;
}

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

export function useSyncTrigger({
  onSync,
  enabled = true,
  hasPendingWork = false,
  intervalMs = 45000,
}: SyncTriggerOptions): boolean {
  const isOnline = useOnlineStatus();
  const wasOnline = useRef(isOnline);
  const callbackRef = useRef(onSync);

  // Keep the latest callback without re-subscribing every render.
  callbackRef.current = onSync;

  const run = useCallback(
    (reason: SyncReason) => {
      void callbackRef.current(reason);
    },
    [],
  );

  // Boot.
  useEffect(() => {
    if (!enabled) return;

    run("boot");
  }, [enabled, run]);

  // Connectivity restored.
  useEffect(() => {
    if (!enabled) return;

    if (!wasOnline.current && isOnline) {
      run("online");
    }

    wasOnline.current = isOnline;
  }, [enabled, isOnline, run]);

  // Periodic retry while work is outstanding.
  useEffect(() => {
    if (!enabled) return;

    const timer = window.setInterval(() => {
      if (isOnline && hasPendingWork) {
        run("interval");
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [enabled, hasPendingWork, intervalMs, isOnline, run]);

  // Background Sync wake-up from the service worker.
  useEffect(() => {
    if (!enabled) return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      const payload = event.data as { type?: string } | null;

      if (payload?.type === "BARBERX_SYNC") {
        run("service-worker");
      }
    };

    navigator.serviceWorker.addEventListener("message", handleMessage);

    return () =>
      navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [enabled, run]);

  return isOnline;
}
