"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  ChevronDown,
  Crown,
  Loader2,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCog,
  X,
} from "lucide-react";

import { signOutAction } from "@/app/(auth)/login/actions";
import { BranchSwitcher } from "@/components/layout/branch-switcher";
import { SidebarContent, navSections } from "@/components/layout/sidebar";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { USER_ROLES } from "@/lib/auth/rbac";
import { clearShellCaches } from "@/lib/pwa/cache";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function resolvePageTitle(pathname: string) {
  const match = navSections
    .flatMap((section) => section.items)
    .find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
    );

  return match?.label ?? "Dashboard";
}

/** Sticky frosted header with user profile, branch switcher and theme toggle. */
export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, activeBranch, dataSource, setUserRole, allRoleKeys, getRoleLabel } = useWorkspace();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isSigningOut, startSignOut] = useTransition();
  const pageTitle = resolvePageTitle(pathname);

  function handleSignOut() {
    startSignOut(async () => {
      await signOutAction();
      // Drop cached HTML for this user; keep the IndexedDB sale queue intact.
      await clearShellCaches();
      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <>
      <header className="glass-panel sticky top-0 z-30 flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Buka navigasi"
          className="glass-button grid h-11 w-11 shrink-0 place-items-center lg:hidden"
        >
          <Menu className="h-[18px] w-[18px] text-slate-900 dark:text-white" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              {pageTitle}
            </h1>
            <Badge
              variant={dataSource === "supabase" ? "success" : "warning"}
              className="hidden sm:inline-flex"
            >
              <Sparkles className="h-3 w-3" />
              {dataSource === "supabase" ? "Supabase live" : "Mode demo"}
            </Badge>
          </div>
          <p className="truncate text-xs text-slate-600 dark:text-slate-400">
            {activeBranch.name} · {activeBranch.openHours}
          </p>
        </div>

        <div className="relative hidden xl:block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <input
            type="search"
            placeholder="Cari transaksi, produk, pelanggan…"
            className="glass-input h-11 w-72 pl-10 pr-4 text-sm text-slate-900 outline-none dark:text-white"
          />
        </div>

        <BranchSwitcher />

        <ThemeToggle />

        {dataSource === "demo" && (
          <DropdownMenu>
            <DropdownMenuTrigger className="glass-button flex h-11 items-center gap-2 px-3">
              <Crown className="h-[18px] w-[18px] text-amber-500 dark:text-amber-300" />
              <span className="hidden text-xs font-semibold text-slate-900 dark:text-white sm:block">
                Role
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-700 dark:text-white" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="flex items-center gap-2 text-xs">
                <Crown className="h-3.5 w-3.5 text-amber-500" />
                Switch Role (Demo)
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {allRoleKeys.map((role) => {
                const isBuiltIn = (USER_ROLES as readonly string[]).includes(role);
                return (
                <DropdownMenuItem
                  key={role}
                  onSelect={() => {
                    if (isBuiltIn) setUserRole(role as import("@/lib/auth/rbac").UserRole);
                  }}
                  className={cn("flex items-center gap-2", !isBuiltIn && "opacity-50 pointer-events-none")}
                >
                  <ShieldCheck
                    className={`h-4 w-4 ${user.role === role ? "text-cyan-500" : "text-slate-400"}`}
                  />
                  <span className="flex-1">{getRoleLabel(role)}</span>
                  {!isBuiltIn && <span className="text-[9px] text-slate-400">Custom</span>}
                  {user.role === role && (
                    <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                  )}
                </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <button
          type="button"
          aria-label="Notifikasi"
          className="glass-button relative grid h-10 w-10 place-items-center"
        >
          <Bell className="h-[18px] w-[18px] text-slate-900 dark:text-white" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-cyan-400 ring-2 ring-white/40 dark:ring-black/40" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger className="glass-button flex h-11 items-center gap-2.5 px-2 sm:pl-2.5 sm:pr-3">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 text-[11px] font-bold text-white">
              {user.initials}
            </span>
            <span className="hidden min-w-0 text-left sm:block">
              <span className="block truncate text-xs font-semibold text-slate-900 dark:text-white">
                {user.name}
              </span>
              <span className="block truncate text-[10px] text-slate-600 dark:text-slate-300/80">
                {user.roleLabel}
              </span>
            </span>
            <ChevronDown className="hidden h-4 w-4 text-slate-700 dark:text-white sm:block" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>Akun Saya</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="px-2.5 py-2">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                {user.email || "—"}
              </p>
              <Badge variant="glass" className="mt-2">
                <ShieldCheck className="h-3 w-3" />
                {user.roleLabel}
              </Badge>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings/profile">
                <UserCog className="h-4 w-4" />
                Profil & PIN 6-Digit
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <Settings className="h-4 w-4" />
                Preferensi Sistem
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                handleSignOut();
              }}
              className="text-red-600 dark:text-red-300"
            >
              {isSigningOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <AnimatePresence>
        {mobileNavOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileNavOpen(false)}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="glass-panel absolute inset-y-0 left-0 w-[19rem] overflow-hidden"
            >
              <button
                type="button"
                aria-label="Tutup navigasi"
                onClick={() => setMobileNavOpen(false)}
                className="glass-button absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center"
              >
                <X className="h-4 w-4 text-slate-900 dark:text-white" />
              </button>
              <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
