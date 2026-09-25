"use client";

import { useCallback, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";

import { deriveShift, listAttendanceEventsForDay, listHaircutNotesForBarber, listLeaveRequestsForUser, summarizeLocalBarberMonth } from "@/lib/hrm/repository";
import { flushHrmQueue } from "@/lib/hrm/sync";
import type {
  AttendanceShift,
  BarberMonthlySummary,
  LocalAttendanceEvent,
  LocalHaircutNote,
  LocalLeaveRequest,
} from "@/lib/hrm/types";
import { getLocalDb, isLocalDbAvailable } from "@/lib/pos/dexie/db";
import { useSyncTrigger } from "@/lib/pwa/use-sync-trigger";

const EMPTY_SUMMARY: BarberMonthlySummary = {
  revenue: 0,
  commission: 0,
  transactions: 0,
  services: 0,
  averageRating: null,
  dailySeries: [],
};

// ── Data ────────────────────────────────────────────────────────────────────

export function useAttendanceDay(userId: string): {
  events: LocalAttendanceEvent[];
  shift: AttendanceShift;
} {
  const events = useLiveQuery(
    async () => {
      if (!isLocalDbAvailable() || !userId) return [];

      return listAttendanceEventsForDay(userId);
    },
    [userId],
    [] as LocalAttendanceEvent[],
  );

  return { events, shift: deriveShift(events) };
}

export function useLeaveRequests(userId: string): LocalLeaveRequest[] {
  return useLiveQuery(
    async () => {
      if (!isLocalDbAvailable() || !userId) return [];

      return listLeaveRequestsForUser(userId);
    },
    [userId],
    [] as LocalLeaveRequest[],
  );
}

export function useHaircutNotes(barberId: string): LocalHaircutNote[] {
  return useLiveQuery(
    async () => {
      if (!isLocalDbAvailable() || !barberId) return [];

      return listHaircutNotesForBarber(barberId);
    },
    [barberId],
    [] as LocalHaircutNote[],
  );
}

/** Month-to-date revenue for a barber, aggregated from the local POS queue. */
export function useLocalBarberMonth(barberId: string): BarberMonthlySummary {
  return useLiveQuery(
    async () => {
      if (!isLocalDbAvailable() || !barberId) return EMPTY_SUMMARY;

      return summarizeLocalBarberMonth(barberId);
    },
    [barberId],
    EMPTY_SUMMARY,
  );
}

export function usePendingHrmCount(): number {
  return useLiveQuery(
    async () => {
      if (!isLocalDbAvailable()) return 0;

      const db = getLocalDb();

      const [attendance, leave, notes] = await Promise.all([
        db.attendanceEvents.where("synced").equals(0).count(),
        db.leaveRequests.where("synced").equals(0).count(),
        db.haircutNotes.where("synced").equals(0).count(),
      ]);

      return attendance + leave + notes;
    },
    [],
    0,
  );
}

// ── Sync ────────────────────────────────────────────────────────────────────

export interface HrmSyncState {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastMessage: string;
  syncNow: () => Promise<void>;
}

/**
 * Owns the HRM sync loop.
 *
 * `enabled` exists so a parent screen can pass its own `HrmSyncState` down to
 * `AttendanceConsole` without spawning a second interval timer: pass `false`
 * here and the console will use the state you hand it instead.
 */
export function useHrmSync(enabled = true): HrmSyncState {
  const pendingCount = usePendingHrmCount();
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastMessage, setLastMessage] = useState(
    "Absensi dan catatan tersimpan di perangkat lebih dulu.",
  );

  const syncNow = useCallback(async () => {
    if (!isLocalDbAvailable()) return;

    setIsSyncing(true);

    try {
      const result = await flushHrmQueue();
      setLastMessage(result.message);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const isOnline = useSyncTrigger({
    enabled,
    onSync: () => syncNow(),
    hasPendingWork: pendingCount > 0,
  });

  return { isOnline, pendingCount, isSyncing, lastMessage, syncNow };
}
