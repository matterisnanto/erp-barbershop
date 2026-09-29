"use client";

import { Camera, Loader2, RefreshCw, ShieldAlert, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistance } from "@/lib/hrm/geo";
import {
  formatClockTime,
  formatWorkedDuration,
  humanizeAttendanceStatus,
} from "@/lib/hrm/period";
import type { TeamAttendanceRow } from "@/lib/hrm/types";

interface TeamAttendanceListProps {
  rows: TeamAttendanceRow[];
  isLoading: boolean;
  isDemo: boolean;
  message: string;
  onRefresh: () => void;
}

function statusVariant(row: TeamAttendanceRow) {
  if (!row.isWithinRadius) return "danger" as const;
  if (row.status === "LEAVE") return "cyan" as const;
  if (row.status === "ABSENT") return "warning" as const;

  return "success" as const;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "BX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Today's branch roster for the manager.
 *
 * The selfie column is often empty on purpose: the storage read policy is
 * branch-scoped, and a path the viewer may not read comes back without a signed
 * URL. Rows say "Terarsip" rather than showing a broken image.
 */
export function TeamAttendanceList({
  rows,
  isLoading,
  isDemo,
  message,
  onRefresh,
}: TeamAttendanceListProps) {
  const outside = rows.filter((row) => !row.isWithinRadius).length;
  const onShift = rows.filter((row) => !row.clockOut).length;

  return (
    <section className="w-full rounded-2xl border bg-card p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Users className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
            Absensi Tim Hari Ini
          </h2>
          <Badge variant="glass">{rows.length} catatan</Badge>
          {onShift > 0 ? <Badge variant="success">{onShift} bertugas</Badge> : null}
          {outside > 0 ? (
            <Badge variant="danger">
              <ShieldAlert className="h-3 w-3" />
              {outside} luar radius
            </Badge>
          ) : null}
          {isDemo ? <Badge variant="warning">Data contoh</Badge> : null}
        </div>

        <Button
          type="button"
          variant="glass"
          size="sm"
          onClick={onRefresh}
          disabled={isLoading}
          className="text-slate-900 dark:text-white"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Muat Ulang
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/25 py-8 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
          {isLoading ? "Memuat absensi tim…" : message}
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => (
            <div
              key={row.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500/80 to-blue-600/80 text-[11px] font-bold text-white">
                {initials(row.userName)}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {row.userName}
                </p>
                <p className="truncate text-xs tabular-nums text-slate-600 dark:text-slate-400">
                  {formatClockTime(row.clockIn)} →{" "}
                  {row.clockOut ? formatClockTime(row.clockOut) : "belum keluar"}
                  {row.clockOut
                    ? ` · ${formatWorkedDuration(row.clockIn, row.clockOut)}`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={statusVariant(row)}>
                  {humanizeAttendanceStatus(row.status)}
                </Badge>
                {row.distanceMeters !== null ? (
                  <Badge variant="glass">
                    {formatDistance(row.distanceMeters)}
                  </Badge>
                ) : null}
                {row.selfieUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- short-lived signed storage URL
                  <img
                    src={row.selfieUrl}
                    alt={`Selfie absensi ${row.userName}`}
                    className="h-10 w-10 rounded-xl border border-white/20 object-cover"
                  />
                ) : (
                  <span
                    className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/5 text-slate-500 dark:text-slate-400"
                    title="Foto tersimpan; hak akses folder membatasi pratinjau"
                  >
                    <Camera className="h-4 w-4" />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {message}
      </p>
    </section>
  );
}
