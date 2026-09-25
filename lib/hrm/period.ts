/**
 * Date, month and status formatting shared by the HRM screens.
 *
 * Two rules matter here:
 *   1. "Today" is a *local* day, never a UTC one. A 06:00 WIB clock-in is the
 *      previous day in UTC, so every day comparison goes through `localDayKey`.
 *   2. `YYYY-MM-DD` keys coming out of a `date` column are parsed by splitting
 *      the string, not by `new Date(key)`, which would shift the day for any
 *      negative UTC offset.
 */

import type {
  AttendanceStatus,
  LeaveRequestStatus,
  LeaveRequestType,
} from "@/lib/hrm/types";

/** Local calendar day key (`YYYY-MM-DD`) for any Date or ISO timestamp. */
export function localDayKey(value: Date | string = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) return "";

  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

/** `YYYY-MM` bucket key for a month. */
export function monthKeyOf(value: Date | string = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) return "";

  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}`;
}

/** Indonesian month label, e.g. "September 2026". */
export function monthLabelOf(value: Date | string = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Inclusive-start / exclusive-end ISO bounds for a month, ready to hand to a
 * PostgREST `gte` / `lt` filter.
 */
export function monthBounds(value: Date = new Date()): {
  startIso: string;
  endIso: string;
  label: string;
} {
  const start = new Date(value.getFullYear(), value.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(value.getFullYear(), value.getMonth() + 1, 1, 0, 0, 0, 0);

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    label: monthLabelOf(value),
  };
}

/** Local `HH:MM` for an ISO timestamp. */
export function formatClockTime(iso: string | null | undefined): string {
  if (!iso) return "—";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/** Elapsed time between two ISO timestamps, e.g. "7 jam 12 mnt". */
export function formatWorkedDuration(
  fromIso: string | null | undefined,
  toIso: string | null | undefined,
): string {
  if (!fromIso) return "—";

  const from = new Date(fromIso).getTime();
  const to = toIso ? new Date(toIso).getTime() : Date.now();

  if (Number.isNaN(from) || Number.isNaN(to) || to <= from) return "—";

  const totalMinutes = Math.floor((to - from) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes} mnt`;

  return minutes === 0 ? `${hours} jam` : `${hours} jam ${minutes} mnt`;
}

/** Renders a `YYYY-MM-DD` column value without timezone drift, e.g. "26 Sep". */
export function formatDateKey(key: string | null | undefined): string {
  if (!key) return "—";

  const [year, month, day] = key.slice(0, 10).split("-").map(Number);

  if (!year || !month || !day) return key;

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
  }).format(new Date(year, month - 1, day));
}

const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Hadir",
  OUT_OF_RANGE: "Di Luar Radius",
  LEAVE: "Cuti",
  ABSENT: "Tidak Hadir",
};

export function humanizeAttendanceStatus(status: string): string {
  return (
    ATTENDANCE_STATUS_LABELS[status as AttendanceStatus] ??
    status.replace(/_/g, " ")
  );
}

const LEAVE_TYPE_LABELS: Record<LeaveRequestType, string> = {
  LEAVE: "Cuti",
  SHIFT_SWAP: "Tukar Shift",
};

const LEAVE_STATUS_LABELS: Record<LeaveRequestStatus, string> = {
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
};

export function humanizeLeaveType(type: LeaveRequestType): string {
  return LEAVE_TYPE_LABELS[type] ?? type;
}

export function humanizeLeaveStatus(status: LeaveRequestStatus): string {
  return LEAVE_STATUS_LABELS[status] ?? status;
}

/** Minimum lead time a leave request should respect, in days. */
export const LEAVE_NOTICE_DAYS = 1;

/** `YYYY-MM-DD` for today plus an offset, in local time. */
export function dayKeyFromNow(offsetDays: number): string {
  const date = new Date();

  date.setDate(date.getDate() + offsetDays);

  return localDayKey(date);
}
