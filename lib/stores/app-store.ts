/**
 * Zustand global store for BarberX ERP.
 *
 * Holds workspace-level state that persists across navigations:
 * active branch, user session, offline transaction queue, and
 * feature-level toggles.  Keeps React Query as the source of truth
 * for server state; this store handles *client-only* global concerns.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

// ── Types ────────────────────────────────────────────────────────────────────

export type OfflineQueueStatus = "PENDING" | "SYNCING" | "FAILED";

export interface OfflineQueueItem {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
  retries: number;
  status: OfflineQueueStatus;
}

interface AppState {
  // ── Workspace ────────────────────────────────────────────────────────────
  /** Currently selected branch ID (persists across reloads). */
  activeBranchId: string | null;
  setActiveBranchId: (id: string) => void;

  // ── POS Session ──────────────────────────────────────────────────────────
  /** Cashier open-shift reference (POS_OPEN / POS_CLOSE). */
  shiftOpen: boolean;
  setShiftOpen: (open: boolean) => void;

  // ── Offline Queue ────────────────────────────────────────────────────────
  offlineQueue: OfflineQueueItem[];
  enqueueOffline: (item: Omit<OfflineQueueItem, "createdAt" | "retries" | "status">) => void;
  removeOffline: (id: string) => void;
  clearOfflineQueue: () => void;
  markOfflineSynced: (id: string) => void;
  markOfflineFailed: (id: string) => void;

  // ── UI State ─────────────────────────────────────────────────────────────
  /** Global sidebar collapsed state. */
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  /** POS quick-search query shared between grid and cart. */
  posSearchQuery: string;
  setPosSearchQuery: (q: string) => void;
}

// ── Store ────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Workspace
      activeBranchId: null,
      setActiveBranchId: (id) => set({ activeBranchId: id }),

      // POS
      shiftOpen: false,
      setShiftOpen: (open) => set({ shiftOpen: open }),

      // Offline Queue
      offlineQueue: [],
      enqueueOffline: (item) =>
        set((s) => ({
          offlineQueue: [
            ...s.offlineQueue,
            {
              ...item,
              createdAt: new Date().toISOString(),
              retries: 0,
              status: "PENDING" as OfflineQueueStatus,
            },
          ],
        })),
      removeOffline: (id) =>
        set((s) => ({
          offlineQueue: s.offlineQueue.filter((i) => i.id !== id),
        })),
      clearOfflineQueue: () => set({ offlineQueue: [] }),
      markOfflineSynced: (id) =>
        set((s) => ({
          offlineQueue: s.offlineQueue.filter((i) => i.id !== id),
        })),
      markOfflineFailed: (id) =>
        set((s) => ({
          offlineQueue: s.offlineQueue.map((i) =>
            i.id === id ? { ...i, status: "FAILED" as OfflineQueueStatus, retries: i.retries + 1 } : i,
          ),
        })),

      // UI
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

      posSearchQuery: "",
      setPosSearchQuery: (q) => set({ posSearchQuery: q }),
    }),
    {
      name: "barberx-app-store",
      partialize: (state) => ({
        activeBranchId: state.activeBranchId,
        shiftOpen: state.shiftOpen,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    },
  ),
);
