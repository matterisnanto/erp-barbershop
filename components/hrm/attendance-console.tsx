"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Fingerprint,
  Loader2,
  LogIn,
  LogOut,
  Info,
} from "lucide-react";

import { GeofenceCard } from "@/components/hrm/geofence-card";
import { HrmSyncBar } from "@/components/hrm/hrm-sync-bar";
import { PhotoCapture } from "@/components/media/photo-capture";
import { ShiftSummary } from "@/components/hrm/shift-summary";
import { TeamAttendanceList } from "@/components/hrm/team-attendance-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { logAttendanceAuditAction, fetchTeamAttendanceAction } from "@/app/(dashboard)/hrm/actions";
import {
  useAttendanceDay,
  useHrmSync,
  type HrmSyncState,
} from "@/lib/hrm/hooks";
import { localDayKey } from "@/lib/hrm/period";
import { enqueueAttendanceEvent } from "@/lib/hrm/repository";
import {
  checkGeofence,
  getCurrentReading,
  isGeolocationSupported,
  type GeofenceCheck,
  type GeoReading,
  type GeofenceTarget,
} from "@/lib/hrm/geo";
import type { SelfieCapture } from "@/lib/hrm/selfie";
import type {
  AttendanceKind,
  AttendanceStatus,
  LocalAttendanceEvent,
  TeamAttendanceRow,
} from "@/lib/hrm/types";
import { newOfflineGuid } from "@/lib/pos/dexie/db";
import { requestBackgroundSync } from "@/lib/pwa/background-sync";
import type { DataSource } from "@/lib/types/workspace";
import { cn } from "@/lib/utils";

interface AttendanceConsoleProps {
  staffId: string;
  staffName: string;
  branchId: string;
  branchName: string;
  branchAddress: string;
  /** Geofence anchor of the active branch. */
  target: GeofenceTarget;
  mode: DataSource;
  /** The manager view also lists the branch roster for today. */
  withTeam?: boolean;
  /**
   * Sync state owned by a parent screen (the barber portal). Supplying it stops
   * this component from starting a second sync loop of its own.
   */
  syncState?: HrmSyncState;
  /** Set when the parent already renders its own sync bar. */
  hideSyncBar?: boolean;
}

interface ConsoleFlash {
  tone: "ok" | "warn" | "error";
  message: string;
}

const NOTE_LIMIT = 200;

const FLASH_STYLES: Record<ConsoleFlash["tone"], string> = {
  ok: "border-emerald-400/30 bg-emerald-400/10 text-emerald-800 dark:text-emerald-100",
  warn: "border-amber-400/30 bg-amber-400/10 text-amber-800 dark:text-amber-100",
  error: "border-red-400/30 bg-red-400/10 text-red-700 dark:text-red-200",
};

const FLASH_ICONS = {
  ok: CheckCircle2,
  warn: CircleAlert,
  error: CircleAlert,
} as const;

/**
 * GPS-geofenced attendance with a clock-in/out selfie.
 *
 * Flow: read the device position → capture a selfie → write the event to the
 * Dexie queue → log the audit trail → flush. Nothing is awaited for longer than
 * the local write, so a dropped connection cannot lose an attendance record.
 *
 * The client reading is a proposal. `guard_attendance_geofence()` in Postgres
 * recomputes the distance from the branch's own coordinates and can demote a
 * `PRESENT` to `OUT_OF_RANGE`, which is why the override path is recorded in
 * `audit_logs` rather than only in the browser.
 */
export function AttendanceConsole({
  staffId,
  staffName,
  branchId,
  branchName,
  branchAddress,
  target,
  mode,
  withTeam = false,
  syncState,
  hideSyncBar = false,
}: AttendanceConsoleProps) {
  const { latitude, longitude, radiusMeters } = target;

  // Only run the sync loop when nobody above us already owns one.
  const internalSync = useHrmSync(!syncState);
  const { isOnline, pendingCount, isSyncing, lastMessage, syncNow } =
    syncState ?? internalSync;
  const { events, shift } = useAttendanceDay(staffId);

  const [reading, setReading] = useState<GeoReading | null>(null);
  const [check, setCheck] = useState<GeofenceCheck | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  const [selfie, setSelfie] = useState<SelfieCapture | null>(null);
  const [note, setNote] = useState("");
  const [override, setOverride] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [flash, setFlash] = useState<ConsoleFlash | null>(null);

  const [teamRows, setTeamRows] = useState<TeamAttendanceRow[]>([]);
  const [teamMessage, setTeamMessage] = useState("Memuat absensi tim…");
  const [isTeamDemo, setIsTeamDemo] = useState(false);
  const [isLoadingTeam, setIsLoadingTeam] = useState(withTeam);

  const nextKind: AttendanceKind = shift.isOpen ? "CLOCK_OUT" : "CLOCK_IN";
  const requiresOverride = check !== null && check.verdict !== "INSIDE";

  // ── Positioning ───────────────────────────────────────────────────────────

  const locate = useCallback(async () => {
    setIsLocating(true);
    setGeoError(null);

    try {
      const next = await getCurrentReading();

      setReading(next);
      setCheck(checkGeofence(next, { latitude, longitude, radiusMeters }));
    } catch (cause) {
      setReading(null);
      setCheck(null);
      setOverride(false);
      setGeoError(
        cause instanceof Error ? cause.message : "Gagal mendapatkan lokasi.",
      );
    } finally {
      setIsLocating(false);
    }
  }, [latitude, longitude, radiusMeters]);

  useEffect(() => {
    setSupported(isGeolocationSupported());
  }, []);

  // Ask for a fix on arrival and whenever the active branch changes.
  useEffect(() => {
    void locate();
  }, [locate]);

  // ── Branch roster (manager view) ──────────────────────────────────────────

  const loadTeam = useCallback(async () => {
    if (!withTeam) return;

    setIsLoadingTeam(true);

    try {
      const result = await fetchTeamAttendanceAction({
        branchId,
        date: localDayKey(),
      });

      setTeamRows(result.rows);
      setTeamMessage(result.message);
      setIsTeamDemo(result.isDemo);
    } finally {
      setIsLoadingTeam(false);
    }
  }, [branchId, withTeam]);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  // ── Clock in / out ────────────────────────────────────────────────────────

  async function handleClock() {
    if (!reading || !check) {
      setFlash({ tone: "error", message: "Ambil lokasi GPS lebih dulu." });
      return;
    }

    if (!selfie) {
      setFlash({
        tone: "error",
        message: "Ambil foto selfie terlebih dahulu sebelum absen.",
      });
      return;
    }

    if (requiresOverride && !override) {
      setFlash({
        tone: "warn",
        message:
          "Posisi belum terverifikasi di dalam radius cabang. Centang konfirmasi bila tetap ingin melanjutkan.",
      });
      return;
    }

    const isWithinRadius = check.isWithinRadius;
    const status: AttendanceStatus = isWithinRadius ? "PRESENT" : "OUT_OF_RANGE";
    const capturedAt = new Date().toISOString();

    const event: LocalAttendanceEvent = {
      offlineGuid: newOfflineGuid(),
      userId: staffId,
      userName: staffName,
      branchId,
      kind: nextKind,
      latitude: reading.latitude,
      longitude: reading.longitude,
      accuracyMeters: reading.accuracyMeters,
      distanceMeters: check.distanceMeters,
      isWithinRadius,
      status,
      note: note.trim() ? note.trim() : null,
      selfieDataUrl: selfie.dataUrl,
      selfiePath: null,
      serverAttendanceId: shift.clockIn?.serverAttendanceId ?? null,
      capturedAt,
      synced: 0,
      syncAttempts: 0,
      syncError: null,
      createdAt: capturedAt,
    };

    setIsSubmitting(true);

    try {
      // Local write first: this is the step that must not fail.
      await enqueueAttendanceEvent(event);

      setFlash({
        tone: isWithinRadius ? "ok" : "warn",
        message:
          nextKind === "CLOCK_IN"
            ? isWithinRadius
              ? `Clock-in ${staffName} tersimpan di perangkat, mengunggah selfie…`
              : `Clock-in tercatat di luar radius (${Math.round(check.distanceMeters)} m); akan ditinjau manager.`
            : "Clock-out tersimpan di perangkat, mengunggah selfie…",
      });

      setSelfie(null);
      setNote("");
      setOverride(false);

      // Audit trail is a server concern; a failure here must not undo the
      // attendance record that is already safe on the device.
      const audit = await logAttendanceAuditAction({
        branchId,
        kind: nextKind,
        status,
        distanceMeters: check.distanceMeters,
        accuracyMeters: reading.accuracyMeters,
        isWithinRadius,
        outOfRangeOverride: requiresOverride && override,
        capturedAt,
      });

      if (!audit.ok) {
        setFlash((current) =>
          current ? { tone: "warn", message: `${current.message} ${audit.message}` } : current,
        );
      }

      await requestBackgroundSync();
      await syncNow();
      await locate();
      await loadTeam();
    } catch (cause) {
      setFlash({
        tone: "error",
        message:
          cause instanceof Error
            ? `Absensi gagal disimpan: ${cause.message}`
            : "Absensi gagal disimpan di perangkat.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const FlashIcon = flash ? FLASH_ICONS[flash.tone] : null;
  const KindIcon = nextKind === "CLOCK_IN" ? LogIn : LogOut;
  const kindLabel = nextKind === "CLOCK_IN" ? "Clock-In" : "Clock-Out";
  const canSubmit = Boolean(reading && check && selfie) && !isSubmitting;

  return (
    <div className="w-full space-y-4">
      {hideSyncBar ? null : (
        <HrmSyncBar
          isOnline={isOnline}
          pendingCount={pendingCount}
          isSyncing={isSyncing}
          lastMessage={lastMessage}
          mode={mode}
          onSyncNow={() => void syncNow()}
        />
      )}

      {flash && FlashIcon ? (
        <div
          className={cn(
            "w-full flex items-start gap-3 rounded-2xl border p-3 text-sm",
            FLASH_STYLES[flash.tone],
          )}
        >
          <FlashIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1 leading-relaxed">{flash.message}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setFlash(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-4">
          <GeofenceCard
            branchName={branchName}
            branchAddress={branchAddress}
            radiusMeters={radiusMeters}
            reading={reading}
            check={check}
            isLocating={isLocating}
            error={geoError}
            supported={supported}
            onRefresh={() => void locate()}
          />

          <div className="w-full rounded-2xl border bg-card p-4 shadow-sm space-y-3">
            <PhotoCapture
              capture={selfie}
              onCapture={setSelfie}
              disabled={isSubmitting}
              allowUpload
            />
          </div>
        </div>

        <div className="space-y-4">
          <ShiftSummary shift={shift} events={events} />

          <section className="w-full rounded-2xl border bg-card p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Fingerprint className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                Absensi Berikutnya
              </h2>
              <Badge variant={nextKind === "CLOCK_IN" ? "cyan" : "glass"}>
                <KindIcon className="h-3 w-3" />
                {kindLabel}
              </Badge>
            </div>

            <p className="rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:border-white/10 dark:text-slate-300">
              {nextKind === "CLOCK_IN"
                ? "Belum ada clock-in hari ini. Absen masuk memerlukan posisi dalam radius dan foto selfie."
                : "Anda sedang bertugas. Absen keluar akan mengisi jam pulang pada catatan yang sama."}
            </p>

            <div className="space-y-2">
              <Label htmlFor="attendance-note">Catatan (opsional)</Label>
              <Textarea
                id="attendance-note"
                value={note}
                maxLength={NOTE_LIMIT}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Contoh: datang lebih awal untuk persiapan alat."
                className="min-h-[76px]"
              />
              <p className="text-right text-[10px] text-slate-500 dark:text-slate-400">
                {note.length}/{NOTE_LIMIT}
              </p>
            </div>

            {requiresOverride ? (
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3">
                <input
                  type="checkbox"
                  checked={override}
                  onChange={(event) => setOverride(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-amber-500"
                />
                <span className="space-y-1">
                  <span className="block text-xs font-semibold text-amber-900 dark:text-amber-100">
                    {check?.verdict === "OUTSIDE"
                      ? `Posisi di luar radius (${check ? Math.round(check.distanceMeters) : 0} m)`
                      : "Akurasi GPS lebih kasar dari radius"}
                  </span>
                  <span className="block text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-100/80">
                    Absensi tetap tercatat sebagai di luar radius dan dilaporkan
                    ke audit log untuk ditinjau manager.
                  </span>
                </span>
              </label>
            ) : null}

            <Button
              type="button"
              size="lg"
              onClick={() => void handleClock()}
              disabled={!canSubmit}
              className="w-full h-12 rounded-xl text-base font-semibold shadow-md active:scale-95 transition-all gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KindIcon />
              )}
              {kindLabel} Sekarang
            </Button>

            <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <Info className="h-3 w-3 shrink-0" />
                Lokasi: {reading ? "terbaca" : "belum terbaca"}
              </li>
              <li className="flex items-center gap-2">
                <Info className="h-3 w-3 shrink-0" />
                Selfie: {selfie ? "siap" : "belum diambil"}
              </li>
              <li className="flex items-center gap-2">
                <Info className="h-3 w-3 shrink-0" />
                Radius cabang {radiusMeters} m
                {check ? ` · jarak ${Math.round(check.distanceMeters)} m` : ""}
              </li>
            </ul>
          </section>
        </div>
      </div>

      {withTeam ? (
        <TeamAttendanceList
          rows={teamRows}
          isLoading={isLoadingTeam}
          isDemo={isTeamDemo}
          message={teamMessage}
          onRefresh={() => void loadTeam()}
        />
      ) : null}
    </div>
  );
}
