"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  Camera,
  Crown,
  Home,
  Info,
  Scissors,
  Smartphone,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  fetchBarberMonthAction,
  fetchCommissionTiersAction,
} from "@/app/(dashboard)/hrm/actions";
import { BarberDashboard } from "@/components/barber/barber-dashboard";
import { CommissionTracker } from "@/components/barber/commission-tracker";
import { HaircutNotesPanel } from "@/components/barber/haircut-notes-panel";
import { LeaveRequestPanel } from "@/components/barber/leave-request-panel";
import { AttendanceConsole } from "@/components/hrm/attendance-console";
import { HrmSyncBar } from "@/components/hrm/hrm-sync-bar";
import { Badge } from "@/components/ui/badge";
import type { GeofenceTarget } from "@/lib/hrm/geo";
import { useHrmSync, useLocalBarberMonth } from "@/lib/hrm/hooks";
import type { BarberMonthlySummary, CommissionTier } from "@/lib/hrm/types";
import { usePendingCount } from "@/lib/pos/hooks";
import type { DataSource } from "@/lib/types/workspace";
import { cn } from "@/lib/utils";

type PortalTabId = "home" | "commission" | "notes" | "attendance" | "leave";

interface PortalTab {
  id: PortalTabId;
  label: string;
  icon: LucideIcon;
}

const TABS: PortalTab[] = [
  { id: "home", label: "Beranda", icon: Home },
  { id: "commission", label: "Komisi", icon: Crown },
  { id: "notes", label: "Catatan", icon: Scissors },
  { id: "attendance", label: "Absensi", icon: Camera },
  { id: "leave", label: "Cuti", icon: CalendarClock },
];

interface BarberPortalShellProps {
  barberId: string;
  barberName: string;
  branchId: string;
  branchName: string;
  branchAddress: string;
  target: GeofenceTarget;
  mode: DataSource;
  teammates: { id: string; name: string }[];
  /** Server-resolved when Supabase answered, else the seeded tier fixture. */
  initialTiers: CommissionTier[];
  /** `null` means the database could not answer — the device queue is used. */
  initialSummary: BarberMonthlySummary | null;
  initialMonthLabel: string;
}

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "BX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Barber Self-Service Portal — mobile-first, always-dark glassmorphism.
 *
 * Rendered inside a hard `dark` scope rather than following the app theme,
 * because this screen is a phone-in-the-pocket tool for a barber standing in
 * the shop: a fixed dark treatment keeps the glass surfaces legible under shop
 * lighting and removes one way for it to look broken.
 *
 * The portal owns exactly one sync loop and hands it down to every panel, so
 * four tabs cannot spawn four competing uploaders.
 */
export function BarberPortalShell({
  barberId,
  barberName,
  branchId,
  branchName,
  branchAddress,
  target,
  mode,
  teammates,
  initialTiers,
  initialSummary,
  initialMonthLabel,
}: BarberPortalShellProps) {
  const [activeTab, setActiveTab] = useState<PortalTabId>("home");

  const sync = useHrmSync();
  const localSummary = useLocalBarberMonth(barberId);
  const pendingSales = usePendingCount();

  const [tiers, setTiers] = useState(initialTiers);
  const [remoteSummary, setRemoteSummary] = useState(initialSummary);
  const [monthLabel, setMonthLabel] = useState(initialMonthLabel);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState<string | null>(null);

  // Prefer the database's answer when it exists; otherwise aggregate the sales
  // still sitting on this device.
  const summary = remoteSummary ?? localSummary;
  const source: "server" | "device" = remoteSummary ? "server" : "device";

  const refresh = useCallback(async () => {
    setIsRefreshing(true);

    try {
      const [monthResult, tiersResult] = await Promise.all([
        fetchBarberMonthAction({ barberId }),
        fetchCommissionTiersAction(),
      ]);

      setTiers(tiersResult.tiers);
      setMonthLabel(monthResult.monthLabel);
      setRemoteSummary(monthResult.summary);
      setRefreshMessage(`${monthResult.message} ${tiersResult.message}`);
    } finally {
      setIsRefreshing(false);
    }
  }, [barberId]);

  return (
    <div className="dark">
      {/*
       * A dark "phone stage". The `dark` scope only flips Tailwind's dark:
       * variants — the panels are translucent, so they still need something dark
       * to sit on when the app theme is light. Note there is deliberately no
       * `overflow-hidden` here: it would turn this into a scroll container and
       * break the sticky tab bar below.
       */}
      <div className="relative mx-auto w-full rounded-[28px] border border-white/10 bg-slate-950/90 p-3 shadow-2xl sm:p-4">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]"
        >
          <span className="absolute -left-16 top-12 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl" />
          <span className="absolute -right-16 bottom-20 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
        </span>

        <div className="relative z-10 mx-auto w-full space-y-4 pb-24">
          {/* ── Identity ─────────────────────────────────────────────────── */}
          <header className="relative overflow-hidden rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
            <div className="relative z-10 flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-600 text-base font-bold text-white shadow-lg shadow-cyan-500/25">
                {initialsFrom(barberName)}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-white">
                  {barberName}
                </p>
                <p className="truncate text-xs text-slate-300">
                  Barber · {branchName}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge variant={mode === "supabase" ? "success" : "warning"}>
                    <Sparkles className="h-3 w-3" />
                    {mode === "supabase" ? "Live" : "Mode demo"}
                  </Badge>
                  <Badge variant="glass">
                    <Smartphone className="h-3 w-3" />
                    Portal Mobile
                  </Badge>
                </div>
              </div>
            </div>

            <span className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-violet-500/25 blur-3xl" />
            <span className="pointer-events-none absolute -bottom-12 -left-6 h-32 w-32 rounded-full bg-cyan-400/20 blur-3xl" />
          </header>

          <HrmSyncBar
            isOnline={sync.isOnline}
            pendingCount={sync.pendingCount}
            isSyncing={sync.isSyncing}
            lastMessage={sync.lastMessage}
            mode={mode}
            onSyncNow={() => void sync.syncNow()}
          />

          {source === "server" && pendingSales > 0 ? (
            <p className="flex items-start gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] leading-relaxed text-amber-100">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {pendingSales} transaksi kasir masih di perangkat dan belum masuk
              capaian ini. Angka akan bertambah setelah tersinkron.
            </p>
          ) : null}

          {refreshMessage ? (
            <p className="flex items-start gap-2 rounded-2xl border bg-card px-3 py-2 text-[11px] leading-relaxed text-slate-300 shadow-sm">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {refreshMessage}
            </p>
          ) : null}

          {/* ── Active panel ─────────────────────────────────────────────── */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
            >
              {activeTab === "home" ? (
                <BarberDashboard
                  barberId={barberId}
                  barberName={barberName}
                  branchName={branchName}
                  branchAddress={branchAddress}
                  summary={summary}
                  monthLabel={monthLabel}
                  mode={mode}
                />
              ) : null}

              {activeTab === "commission" ? (
                <CommissionTracker
                  summary={summary}
                  tiers={tiers}
                  monthLabel={monthLabel}
                  source={source}
                  isDemo={mode === "demo"}
                  isRefreshing={isRefreshing}
                  onRefresh={() => void refresh()}
                />
              ) : null}

              {activeTab === "notes" ? (
                <HaircutNotesPanel
                  barberId={barberId}
                  barberName={barberName}
                  onQueued={() => void sync.syncNow()}
                />
              ) : null}

              {activeTab === "attendance" ? (
                <AttendanceConsole
                  staffId={barberId}
                  staffName={barberName}
                  branchId={branchId}
                  branchName={branchName}
                  branchAddress={branchAddress}
                  target={target}
                  mode={mode}
                  syncState={sync}
                  hideSyncBar
                />
              ) : null}

              {activeTab === "leave" ? (
                <LeaveRequestPanel
                  userId={barberId}
                  branchId={branchId}
                  teammates={teammates}
                  onQueued={() => void sync.syncNow()}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>

          {/* ── Bottom tab bar ───────────────────────────────────────────── */}
          <nav
            aria-label="Navigasi portal barber"
            className="sticky bottom-3 z-20 rounded-2xl border border-white/15 bg-black/60 p-1.5 shadow-xl backdrop-blur-xl"
          >
            <div className="grid grid-cols-5 gap-1">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = tab.id === activeTab;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[10px] font-semibold transition-all duration-200 active:scale-95",
                      isActive
                        ? "border border-white/20 bg-white/15 text-white shadow-md"
                        : "border border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-5 w-5",
                        isActive && "text-cyan-300",
                      )}
                      strokeWidth={1.9}
                    />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}
