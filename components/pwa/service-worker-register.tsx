"use client";

import { useEffect } from "react";

import { requestBackgroundSync } from "@/lib/pwa/background-sync";

/**
 * Registers the PWA service worker and asks for Background Sync.
 *
 * Skipped in development on purpose: a caching worker in front of the dev
 * server serves stale chunks and makes hot reload confusing.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    let cancelled = false;

    void (async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });

        if (cancelled) return;

        await requestBackgroundSync();
      } catch {
        // Registration is an enhancement: the POS works without it.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
