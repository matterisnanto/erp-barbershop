"use client";

import { Clock3, LogIn, LogOut, ShieldAlert, Timer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatDistance } from "@/lib/hrm/geo";
import {
  formatClockTime,
  formatWorkedDuration,
  humanizeAttendanceStatus,
} from "@/lib/hrm/period";
import type { AttendanceShift, LocalAttendanceEvent } from "@/lib/hrm/types";
import { cn } from "@/lib/utils";

interface ShiftSummaryProps {
  shift: AttendanceShift;
  /** Every event today, used to count how many times the fence was crossed. */
  events: LocalAttendanceEvent[];
}

function EventRow({
  label,
  event,
  Icon,
}: {
  label: string;
  event: LocalAttendanceEvent | null;
  Icon: typeof LogIn;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10">
      <span
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-xl border",
          event
            ? "border-cyan-400/30 bg-cyan-400/15 text-cyan-700 dark:text-cyan-300"
            : "border-white/20 bg-white/10 text-slate-500 dark:text-slate-400",
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={1.9} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
          {formatClockTime(event?.capturedAt)}
        </p>
      </div>

      {event ? (
        <div className="flex flex-col items-end gap-1">
          <Badge
            variant={
              event.isWithinRadius
                ? "success"
                : event.status === "OUT_OF_RANGE"
                  ? "danger"
                  : "warning"
            }
          >
            {formatDistance(event.distanceMeters)}
          </Badge>
          {event.synced === 0 ? (
            <span className="text-[10px] text-amber-700 dark:text-amber-300">
              menunggu unggah
            </span>
          ) : null}
        </div>
      ) : (
        <Badge variant="glass">—</Badge>
      )}
    </div>
  );
}

/** Today's shift at a glance: when it started, when (if) it ended, and how long. */
export function ShiftSummary({ shift, events }: ShiftSummaryProps) {
  const hasNotClockedIn = !shift.clockIn;
  const isOnShift = shift.isOpen;

  const statusVariant = hasNotClockedIn
    ? "glass"
    : isOnShift
      ? "success"
      : "cyan";
  const statusLabel = hasNotClockedIn
    ? "Belum Absen"
    : isOnShift
      ? "Sedang Bertugas"
      : "Selesai Shift";

  const flaggedEvents = events.filter((event) => !event.isWithinRadius);
  const overrides = events.filter((event) => event.status === "OUT_OF_RANGE");

  return (
    <section className="w-full rounded-2xl border bg-card p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Clock3 className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
          Shift Hari Ini
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusVariant}>{statusLabel}</Badge>
          {shift.clockIn ? (
            <Badge variant="glass">
              <Timer className="h-3 w-3" />
              {formatWorkedDuration(shift.clockIn.capturedAt, shift.clockOut?.capturedAt)}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <EventRow label="Clock-In" event={shift.clockIn} Icon={LogIn} />
        <EventRow label="Clock-Out" event={shift.clockOut} Icon={LogOut} />
      </div>

      {flaggedEvents.length > 0 ? (
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            Catatan geofencing
          </p>
          {flaggedEvents.map((event) => (
            <p
              key={event.offlineGuid}
              className="rounded-2xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-100"
            >
              {event.kind === "CLOCK_IN" ? "Clock-in" : "Clock-out"} pukul{" "}
              {formatClockTime(event.capturedAt)} ·{" "}
              {formatDistance(event.distanceMeters)} dari cabang (akurasi ±{" "}
              {event.accuracyMeters} m) ·{" "}
              {humanizeAttendanceStatus(event.status)}
            </p>
          ))}
        </div>
      ) : null}

      {overrides.length > 0 ? (
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {overrides.length} absensi di luar radius tercatat dan dilaporkan ke
          audit log untuk ditinjau branch manager.
        </p>
      ) : null}

      {events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/25 py-6 text-center text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
          Belum ada aktivitas absensi tercatat hari ini di perangkat ini.
        </p>
      ) : null}
    </section>
  );
}
