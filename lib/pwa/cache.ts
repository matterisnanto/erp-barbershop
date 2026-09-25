/**
 * Service worker shell cache management.
 *
 * The worker caches navigations so the dashboard and POS open without a
 * network. That cache can contain rendered HTML for the signed-in staff
 * member, so it is purged on sign-out.
 *
 * The IndexedDB sale queue is deliberately NOT touched: an offline transaction
 * must survive a sign-out rather than being silently lost.
 */

export async function clearShellCaches(): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;

  try {
    const keys = await caches.keys();

    await Promise.all(keys.map((key) => caches.delete(key)));
  } catch {
    // Cache storage can be unavailable in private mode; nothing to purge.
  }
}
