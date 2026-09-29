"use client";

import {
  CalendarClock,
  Camera,
  ClipboardList,
  Home,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/* ── Tab definitions ────────────────────────────────────────────────────────── */

export type PortalTabId =
  | "home"
  | "commission"
  | "notes"
  | "attendance"
  | "leave";

interface TabDef {
  id: PortalTabId;
  label: string;
  shortLabel: string;
  Icon: LucideIcon;
}

export const PORTAL_TABS: TabDef[] = [
  { id: "home",       label: "Beranda",  shortLabel: "Home",     Icon: Home },
  { id: "commission", label: "Komisi",   shortLabel: "Komisi",   Icon: Wallet },
  { id: "notes",      label: "Catatan",  shortLabel: "Catatan",  Icon: ClipboardList },
  { id: "attendance", label: "Absensi",  shortLabel: "Absensi",  Icon: Camera },
  { id: "leave",      label: "Cuti",     shortLabel: "Cuti",     Icon: CalendarClock },
];

/* ── Shared props ───────────────────────────────────────────────────────────── */

interface NavProps {
  activeTab: PortalTabId;
  onTabChange: (tab: PortalTabId) => void;
}

/* ── Desktop horizontal tab bar (sm+) ───────────────────────────────────────── */

export function BarberDesktopNav({ activeTab, onTabChange }: NavProps) {
  return (
    <nav
      aria-label="Navigasi portal barber"
      className="hidden sm:flex items-center gap-1 rounded-2xl border bg-card p-1 shadow-sm"
    >
      {PORTAL_TABS.map(({ id, label, Icon }) => {
        const isActive = id === activeTab;

        return (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.97]",
              isActive
                ? "bg-primary/10 text-primary shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon
              className="h-4 w-4"
              strokeWidth={isActive ? 2.2 : 1.8}
            />
            {label}
          </button>
        );
      })}
    </nav>
  );
}

/* ── Mobile floating bottom bar (below sm) ──────────────────────────────────── */

export function BarberBottomNav({ activeTab, onTabChange }: NavProps) {
  return (
    <nav
      aria-label="Navigasi portal barber"
      className="fixed bottom-3 left-3 right-3 z-50 h-16 rounded-2xl border border-border bg-card/90 shadow-xl backdrop-blur-md sm:hidden"
    >
      <div className="grid h-full grid-cols-5 items-center px-1">
        {PORTAL_TABS.map(({ id, shortLabel, Icon }) => {
          const isActive = id === activeTab;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group relative flex h-full flex-col items-center justify-center gap-0.5 rounded-xl transition-all duration-200 active:scale-95",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {/* ── Icon ── */}
              <span
                className={cn(
                  "grid h-10 w-10 place-items-center rounded-full transition-all duration-200",
                  isActive
                    ? "scale-110 bg-primary/10 text-primary"
                    : "scale-100 text-inherit group-hover:bg-muted",
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.8} />
              </span>

              {/* ── Label ── */}
              <span
                className={cn(
                  "text-[10px] leading-tight transition-all",
                  isActive ? "font-semibold" : "font-medium",
                )}
              >
                {shortLabel}
              </span>

              {/* ── Active dot indicator ── */}
              {isActive && (
                <span className="absolute -bottom-0.5 left-1/2 h-1 w-4 -translate-x-1/2 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
