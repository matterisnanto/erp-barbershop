/* eslint-disable no-undef */
/**
 * BarberX ERP service worker.
 *
 * Responsibilities:
 *   1. keep the app shell (POS, attendance, barber portal, dashboard, offline
 *      page) available with no network so those screens open during an outage —
 *      a barber with no signal must still be able to clock in,
 *   2. serve Next.js static chunks cache-first (they are immutable),
 *   3. wake the page up with a Background Sync event when connectivity
 *      returns, so the IndexedDB sale queue can be uploaded.
 *
 * The queue itself lives in Dexie/IndexedDB and is flushed by the page: the
 * sync rules (idempotency by offline_id, invoice numbering, audit trail) must
 * not be duplicated here, so the worker only pings its clients.
 */

// Bumped when the shell list changes so `activate` purges the older cache.
const CACHE_NAME = "barberx-shell-v2";

// Deliberately does **not** include the supply chain screens: every supply
// chain mutation (goods receipt, RTV approval, stock transfer) is online-only,
// because a debit note number must be issued exactly once. Precaching a screen
// that cannot do anything without a network would only promise more than it
// keeps.
const APP_SHELL = [
  "/",
  "/pos",
  "/hrm/attendances",
  "/barber-portal",
  "/offline",
  "/company-profile",
  "/manifest.webmanifest",
  "/icons/icon.svg",
];

const SYNC_TAG = "barberx-sync";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      // Best effort: a single failing URL must not abort the install.
      await Promise.all(
        APP_SHELL.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: "reload" }));
          } catch {
            /* offline during install — the fetch handler will backfill */
          }
        }),
      );

      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
      );

      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.disable();
      }

      await self.clients.claim();
    })(),
  );
});

async function notifyClientsToSync() {
  const clientList = await self.clients.matchAll({
    includeUncontrolled: true,
    type: "window",
  });

  for (const client of clientList) {
    client.postMessage({ type: "BARBERX_SYNC" });
  }
}

/** Background Sync: the browser fires this when connectivity comes back. */
self.addEventListener("sync", (event) => {
  if (event.tag === SYNC_TAG) {
    event.waitUntil(notifyClientsToSync());
  }
});

/** Periodic Background Sync (Chromium, installed PWAs). */
self.addEventListener("periodicsync", (event) => {
  if (event.tag === SYNC_TAG) {
    event.waitUntil(notifyClientsToSync());
  }
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "BARBERX_REQUEST_SYNC") {
    event.waitUntil(notifyClientsToSync());
  }
});

function isCacheableAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/manifest.webmanifest"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Never interfere with writes, and let cross-origin traffic (Supabase, map
  // tiles) go straight to the network — the app already handles its absence.
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (isCacheableAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);

        if (cached) return cached;

        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }

        return response;
      })(),
    );

    return;
  }

  const isNavigation = request.mode === "navigate";
  const isRscRequest =
    url.searchParams.has("_rsc") || request.headers.get("RSC") === "1";

  if (!isNavigation && !isRscRequest) return;

  // Network-first: fresh data when online, cached shell when not.
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }

        return response;
      } catch {
        const cached = await caches.match(request, { ignoreSearch: isRscRequest });

        if (cached) return cached;

        if (isNavigation) {
          const fallback = await caches.match("/offline", { ignoreSearch: true });

          if (fallback) return fallback;
        }

        return new Response(
          JSON.stringify({ error: "offline", message: "Tidak ada koneksi." }),
          {
            status: 503,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    })(),
  );
});
