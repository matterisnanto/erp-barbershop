import { getLocalDb } from "@/lib/pos/dexie/db";
import { buildDailySeries } from "@/lib/hrm/commission";
import { localDayKey, monthKeyOf } from "@/lib/hrm/period";
import type {
  AttendanceShift,
  BarberMonthlySummary,
  LocalAttendanceEvent,
  LocalHaircutNote,
  LocalLeaveRequest,
  LeaveRequestStatus,
} from "@/lib/hrm/types";

/** All functions here touch IndexedDB and must run in the browser. */

// ── Attendance ───────────────────────────────────────────────────────────────

export async function enqueueAttendanceEvent(
  event: LocalAttendanceEvent,
): Promise<void> {
  await getLocalDb().attendanceEvents.put(event);
}

export async function listPendingAttendanceEvents(): Promise<
  LocalAttendanceEvent[]
> {
  return getLocalDb()
    .attendanceEvents.where("synced")
    .equals(0)
    .toArray();
}

export async function countPendingAttendanceEvents(): Promise<number> {
  return getLocalDb().attendanceEvents.where("synced").equals(0).count();
}

export async function markAttendanceSynced(
  offlineGuid: string,
  patch: { serverAttendanceId: string | null; selfiePath: string | null },
): Promise<void> {
  await getLocalDb().attendanceEvents.update(offlineGuid, {
    synced: 1,
    serverAttendanceId: patch.serverAttendanceId,
    selfiePath: patch.selfiePath,
    syncError: null,
  });
}

export async function markAttendanceError(
  offlineGuid: string,
  message: string,
): Promise<void> {
  const db = getLocalDb();
  const existing = await db.attendanceEvents.get(offlineGuid);

  await db.attendanceEvents.update(offlineGuid, {
    syncAttempts: (existing?.syncAttempts ?? 0) + 1,
    syncError: message.slice(0, 300),
  });
}

export async function listAttendanceEventsForDay(
  userId: string,
  date: Date = new Date(),
): Promise<LocalAttendanceEvent[]> {
  const events = await getLocalDb()
    .attendanceEvents.where("userId")
    .equals(userId)
    .toArray();

  const key = localDayKey(date);

  return events
    .filter((event) => localDayKey(event.capturedAt) === key)
    .sort(
      (a, b) =>
        new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime(),
    );
}

/** Collapses a day of events into the current shift state. */
export function deriveShift(events: LocalAttendanceEvent[]): AttendanceShift {
  const sorted = [...events].sort(
    (a, b) =>
      new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime(),
  );

  const clockIns = sorted.filter((event) => event.kind === "CLOCK_IN");
  const clockOuts = sorted.filter((event) => event.kind === "CLOCK_OUT");

  const clockIn = clockIns.at(-1) ?? null;
  const clockOut = clockOuts.at(-1) ?? null;

  const isOpen = Boolean(
    clockIn &&
      (!clockOut ||
        new Date(clockOut.capturedAt).getTime() <
          new Date(clockIn.capturedAt).getTime()),
  );

  return {
    clockIn,
    clockOut,
    isOpen,
    latest: sorted.at(-1) ?? null,
  };
}

// ── Leave & shift-swap requests ─────────────────────────────────────────────

export async function enqueueLeaveRequest(
  request: LocalLeaveRequest,
): Promise<void> {
  await getLocalDb().leaveRequests.put(request);
}

export async function listLeaveRequestsForUser(
  userId: string,
): Promise<LocalLeaveRequest[]> {
  const rows = await getLocalDb()
    .leaveRequests.where("userId")
    .equals(userId)
    .toArray();

  return rows.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function listPendingLeaveRequests(): Promise<LocalLeaveRequest[]> {
  return getLocalDb().leaveRequests.where("synced").equals(0).toArray();
}

export async function markLeaveRequestSynced(offlineGuid: string): Promise<void> {
  await getLocalDb().leaveRequests.update(offlineGuid, {
    synced: 1,
    syncError: null,
  });
}

export async function markLeaveRequestError(
  offlineGuid: string,
  message: string,
): Promise<void> {
  const db = getLocalDb();
  const existing = await db.leaveRequests.get(offlineGuid);

  await db.leaveRequests.update(offlineGuid, {
    syncAttempts: (existing?.syncAttempts ?? 0) + 1,
    syncError: message.slice(0, 300),
  });
}

export async function updateLeaveRequestStatus(
  offlineGuid: string,
  status: LeaveRequestStatus,
): Promise<void> {
  await getLocalDb().leaveRequests.update(offlineGuid, { status });
}

// ── Haircut notes ───────────────────────────────────────────────────────────

export async function enqueueHaircutNote(note: LocalHaircutNote): Promise<void> {
  await getLocalDb().haircutNotes.put(note);
}

export async function listHaircutNotesForBarber(
  barberId: string,
): Promise<LocalHaircutNote[]> {
  const rows = await getLocalDb()
    .haircutNotes.where("barberId")
    .equals(barberId)
    .toArray();

  return rows.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function listPendingHaircutNotes(): Promise<LocalHaircutNote[]> {
  return getLocalDb().haircutNotes.where("synced").equals(0).toArray();
}

export async function markHaircutNoteSynced(
  offlineGuid: string,
  patch: { customerId: string | null; photoPath: string | null },
): Promise<void> {
  await getLocalDb().haircutNotes.update(offlineGuid, {
    synced: 1,
    customerId: patch.customerId,
    photoPath: patch.photoPath,
    syncError: null,
  });
}

export async function markHaircutNoteError(
  offlineGuid: string,
  message: string,
): Promise<void> {
  const db = getLocalDb();
  const existing = await db.haircutNotes.get(offlineGuid);

  await db.haircutNotes.update(offlineGuid, {
    syncAttempts: (existing?.syncAttempts ?? 0) + 1,
    syncError: message.slice(0, 300),
  });
}

// ── Local commission summary (demo / offline) ───────────────────────────────

/**
 * Aggregates a barber's month from the local POS queue, so the commission
 * tracker works with no backend. Mirrors the Supabase query used when the
 * database is reachable.
 */
export async function summarizeLocalBarberMonth(
  barberId: string,
  monthDate: Date = new Date(),
): Promise<BarberMonthlySummary> {
  const transactions = await getLocalDb().offlineTransactions.toArray();

  const monthKey = monthKeyOf(monthDate);

  let revenue = 0;
  let commission = 0;
  let services = 0;
  const transactionIds = new Set<string>();
  const rows: { createdAt: string; revenue: number }[] = [];

  for (const transaction of transactions) {
    if (transaction.status !== "COMPLETED") continue;
    if (monthKeyOf(transaction.createdAt) !== monthKey) continue;

    let touched = false;

    for (const item of transaction.items) {
      if (item.barberId !== barberId) continue;

      const lineRevenue = item.price * item.quantity;

      revenue += lineRevenue;
      commission += item.commissionAmount;
      if (item.isService) services += item.quantity;
      touched = true;

      rows.push({ createdAt: transaction.createdAt, revenue: lineRevenue });
    }

    if (touched) transactionIds.add(transaction.offlineGuid);
  }

  return {
    revenue: Math.round(revenue),
    commission: Math.round(commission),
    transactions: transactionIds.size,
    services,
    averageRating: null,
    dailySeries: buildDailySeries(rows, monthDate),
  };
}
