import type { Metadata } from "next";
import { Fingerprint, MapPin, ShieldCheck, Smartphone } from "lucide-react";

import { AttendanceConsole } from "@/components/hrm/attendance-console";
import { Badge } from "@/components/ui/badge";
import { getSessionContext } from "@/lib/auth/session";
import { branches as demoBranches, currentUser } from "@/lib/mock-data";
import type { DataSource } from "@/lib/types/workspace";

export const metadata: Metadata = {
  title: "Absensi GPS & Selfie",
  description:
    "Absensi HRM berbasis geofencing: verifikasi radius cabang dengan Geolocation API dan foto selfie clock-in/clock-out yang disimpan ke Supabase Storage.",
};

/**
 * GPS-geofenced attendance.
 *
 * The page only resolves *who* is clocking in and *where* the fence is; all of
 * the capture, queueing and sync behaviour lives in `AttendanceConsole`.
 */
export default async function AttendancesPage() {
  const session = await getSessionContext();

  const fallbackBranch = demoBranches[0];
  const activeBranch =
    session?.branches.find((branch) => branch.id === session.user.branchId) ??
    session?.branches[0] ??
    fallbackBranch;

  const staffId = session?.user.id ?? currentUser.id;
  const staffName = session?.user.name ?? currentUser.name;
  const mode: DataSource = session ? "supabase" : "demo";

  return (
    <div className="space-y-3 sm:space-y-5">
      <section className="glass-card relative overflow-hidden p-3 sm:p-6">
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <MapPin className="h-3 w-3" />
              Geofencing GPS
            </Badge>
            <Badge variant="glass">
              <Fingerprint className="h-3 w-3" />
              Selfie wajib clock-in/out
            </Badge>
            <Badge variant={mode === "supabase" ? "success" : "warning"}>
              <ShieldCheck className="h-3 w-3" />
              {mode === "supabase"
                ? "Status final dihitung server"
                : "Mode demo · tanpa backend"}
            </Badge>
          </div>

          <h2 className="text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Absensi Kehadiran Barista &amp; Barber
          </h2>
          <p className="max-w-3xl text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Staf melakukan clock-in hanya bila posisi perangkat berada di dalam
            radius {activeBranch.radiusMeters} m dari {activeBranch.name}.
            Verifikasi awal memakai HTML5 Geolocation API, lalu{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 text-[11px]">
              guard_attendance_geofence()
            </code>{" "}
            menghitung ulang jaraknya di Postgres dari koordinat cabang — jadi
            posisi yang dimanipulasi di browser tidak bisa menghasilkan status
            hadir.
          </p>
        </div>

        <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
      </section>

      <section className="glass-card flex items-start gap-3 p-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-400/15">
          <Smartphone className="h-5 w-5 text-cyan-700 dark:text-cyan-300" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Absensi tersimpan di perangkat lebih dulu
          </p>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Foto selfie dikompres di browser, lalu foto dan koordinat masuk ke
            antrean IndexedDB. Unggahan ke Supabase Storage berjalan otomatis
            saat sinyal tersedia, sehingga absensi tidak pernah hilang karena
            koneksi di dalam mal. Kamera dan GPS memerlukan HTTPS (atau
            localhost).
          </p>
        </div>
      </section>

      <AttendanceConsole
        staffId={staffId}
        staffName={staffName}
        branchId={activeBranch.id}
        branchName={activeBranch.name}
        branchAddress={activeBranch.address}
        target={{
          latitude: activeBranch.latitude,
          longitude: activeBranch.longitude,
          radiusMeters: activeBranch.radiusMeters,
        }}
        mode={mode}
        withTeam
      />
    </div>
  );
}
