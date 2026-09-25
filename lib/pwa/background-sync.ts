/**
 * Background Sync helper.
 *
 * Only Chromium implements the SyncManager, and only for an actively
 * registered worker. Everywhere else this is a no-op and the page's `online`
 * handler does the flushing — which is why failures return `false` instead of
 * throwing.
 */

const SYNC_TAG = "barberx-sync";

interface SyncManagerLike {
  register(tag: string): Promise<void>;
}

export function supportsBackgroundSync(): boolean {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return false;
  }

  return "SyncManager" in window;
}

/**
 * Asks the browser to wake the service worker when connectivity returns.
 * The worker then pings open pages, which flush the Dexie queue.
 */
export async function requestBackgroundSync(
  tag: string = SYNC_TAG,
): Promise<boolean> {
  if (!supportsBackgroundSync()) return false;

  try {
    const registration = await navigator.serviceWorker.ready;

    const sync = (
      registration as ServiceWorkerRegistration & { sync?: SyncManagerLike }
    ).sync;

    if (!sync) return false;

    await sync.register(tag);

    return true;
  } catch {
    return false;
  }
}
