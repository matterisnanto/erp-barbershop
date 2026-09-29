"use client";

import {
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistance, type GeofenceCheck, type GeoReading } from "@/lib/hrm/geo";
import { cn } from "@/lib/utils";

interface GeofenceCardProps {
  branchName: string;
  branchAddress: string;
  radiusMeters: number;
  reading: GeoReading | null;
  check: GeofenceCheck | null;
  isLocating: boolean;
  error: string | null;
  supported: boolean;
  onRefresh: () => void;
}

const VERDICT_META = {
  INSIDE: {
    label: "Dalam Radius",
    variant: "success" as const,
    Icon: ShieldCheck,
    ring: "border-emerald-400/50",
  },
  UNCERTAIN: {
    label: "Akurasi Rendah",
    variant: "warning" as const,
    Icon: ShieldAlert,
    ring: "border-amber-400/50",
  },
  OUTSIDE: {
    label: "Di Luar Radius",
    variant: "danger" as const,
    Icon: ShieldAlert,
    ring: "border-red-400/50",
  },
};

/**
 * Live GPS readout for the branch geofence.
 *
 * This card reports the *device's* proposal only. The authoritative verdict is
 * recomputed in Postgres by `guard_attendance_geofence()` from the branch's own
 * coordinates, so a spoofed reading cannot produce a `PRESENT` row — which is
 * why the card says "perkiraan" rather than "diterima".
 */
export function GeofenceCard({
  branchName,
  branchAddress,
  radiusMeters,
  reading,
  check,
  isLocating,
  error,
  supported,
  onRefresh,
}: GeofenceCardProps) {
  const StatusIcon = check ? VERDICT_META[check.verdict].Icon : Crosshair;
  const statusLabel = check
    ? VERDICT_META[check.verdict].label
    : "Menunggu pembacaan GPS";
  const statusVariant = check ? VERDICT_META[check.verdict].variant : "glass";
  const fenceRing = check
    ? VERDICT_META[check.verdict].ring
    : "border-white/25 dark:border-white/15";

  // Radar: the inner circle is the fence, the outer one is 2× the fence. The
  // marker sits on the real bearing and its distance from the centre is
  // distance/2·radius, so a marker inside the inner circle is inside the fence.
  const markerRadiusPercent = check
    ? Math.min(46, (check.distanceMeters / (radiusMeters * 2)) * 46)
    : 0;
  const markerAngle = ((check?.bearingDegrees ?? 0) - 90) * (Math.PI / 180);
  const markerX = 50 + markerRadiusPercent * Math.cos(markerAngle);
  const markerY = 50 + markerRadiusPercent * Math.sin(markerAngle);

  return (
    <section className="w-full rounded-2xl border bg-card p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="min-w-0 space-y-1">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <MapPin className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
            Geofencing Lokasi Cabang
          </h2>
          <p className="truncate text-xs text-slate-600 dark:text-slate-400">
            {branchName} · {branchAddress}
          </p>
        </div>

        <Badge variant={statusVariant}>
          <StatusIcon className="h-3 w-3" />
          {statusLabel}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
        {/* Radar */}
        <div className="relative mx-auto aspect-square w-full max-w-[15rem]">
          <div className="absolute inset-0 rounded-full border border-white/20 bg-white/5 dark:border-white/10" />
          <div className="absolute inset-[14%] rounded-full border border-dashed border-white/25 dark:border-white/15" />
          <div
            className={cn(
              "absolute inset-[28%] rounded-full border transition-colors duration-300",
              fenceRing,
            )}
          />

          {/* Cross hairs */}
          <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/10" />
          <div className="absolute top-1/2 h-px w-full -translate-y-1/2 bg-white/10" />

          {/* Branch anchor */}
          <span className="absolute left-1/2 top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg shadow-cyan-500/30">
            <Crosshair className="h-3.5 w-3.5" />
          </span>

          {/* Device marker */}
          {check ? (
            <span
              className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80 bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.75)] transition-all duration-500"
              style={{ left: `${markerX}%`, top: `${markerY}%` }}
              title={`${formatDistance(check.distanceMeters)} dari titik cabang`}
            />
          ) : null}

          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-slate-500 dark:text-slate-400">
            garis dalam = radius {radiusMeters} m
          </span>
        </div>

        {/* Metrics */}
        <dl className="grid gap-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 dark:border-white/10">
            <dt className="text-xs text-slate-600 dark:text-slate-400">
              Jarak ke cabang
            </dt>
            <dd className="text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {check ? formatDistance(check.distanceMeters) : "—"}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 dark:border-white/10">
            <dt className="text-xs text-slate-600 dark:text-slate-400">
              Akurasi GPS
            </dt>
            <dd
              className={cn(
                "text-sm font-semibold tabular-nums",
                check?.isAccuracySuspect
                  ? "text-amber-700 dark:text-amber-300"
                  : "text-slate-900 dark:text-white",
              )}
            >
              {reading ? `± ${reading.accuracyMeters} m` : "—"}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 dark:border-white/10">
            <dt className="text-xs text-slate-600 dark:text-slate-400">
              Koordinat
            </dt>
            <dd className="font-mono text-[11px] text-slate-800 dark:text-slate-100">
              {reading
                ? `${reading.latitude.toFixed(5)}, ${reading.longitude.toFixed(5)}`
                : "—"}
            </dd>
          </div>
        </dl>
      </div>

      {error ? (
        <p className="flex items-start gap-2 rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-xs leading-relaxed text-red-700 dark:text-red-200">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}

      {!supported ? (
        <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-700 dark:text-amber-200">
          Browser ini tidak menyediakan Geolocation API. Absensi GPS hanya dapat
          dilakukan dari browser pendukung (Chrome/Edge/Safari terbaru) pada
          koneksi HTTPS.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Angka di atas adalah perkiraan perangkat. Server menghitung ulang jarak
          dari koordinat cabang dan menetapkan status final.
        </p>
        <Button
          type="button"
          variant="glass"
          size="sm"
          onClick={onRefresh}
          disabled={isLocating || !supported}
          className="text-slate-900 dark:text-white"
        >
          {isLocating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Perbarui Lokasi
        </Button>
      </div>
    </section>
  );
}
