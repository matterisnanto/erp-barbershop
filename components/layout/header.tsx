"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronDown, Crown, Loader2, LogOut, Menu, Search, Settings, ShieldCheck, Sparkles, UserCog, X } from "lucide-react";
import { signOutAction } from "@/app/(auth)/login/actions";
import { BranchSwitcher } from "@/components/layout/branch-switcher";
import { SidebarContent, navSections } from "@/components/layout/sidebar";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { USER_ROLES } from "@/lib/auth/rbac";
import { clearShellCaches } from "@/lib/pwa/cache";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

function resolvePageTitle(pathname: string) {
  // Strip /erp-barber prefix for matching, then check exact match
  const stripped = pathname.replace(/^\/erp-barber/, "") || "/dashboard";
  const match = navSections.flatMap((s) => s.items).find((i) => {
    const itemPath = i.href.replace(/^\/erp-barber/, "") || "/dashboard";
    return itemPath === "/dashboard" ? stripped === itemPath : stripped.startsWith(itemPath);
  });
  return match?.label ?? "Dashboard";
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, activeBranch, dataSource, setUserRole, allRoleKeys, getRoleLabel } = useWorkspace();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isSigningOut, startSignOut] = useTransition();
  const pageTitle = resolvePageTitle(pathname);
  function handleSignOut() { startSignOut(async () => { await signOutAction(); await clearShellCaches(); router.replace("/erp-barber"); router.refresh(); }); }
  return (<>
    <header className="sticky top-0 z-40 h-14 sm:h-16 w-full bg-background/95 backdrop-blur-md border-b border-border px-3 sm:px-6 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <button type="button" onClick={() => setMobileNavOpen(true)} aria-label="Buka navigasi" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-muted/50 text-foreground transition-colors hover:bg-muted sm:hidden"><Menu className="h-4 w-4" /></button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-sm sm:text-base font-bold tracking-tight text-foreground">{pageTitle}</h1>
            <Badge variant={dataSource === "supabase" ? "success" : "warning"} className="hidden sm:inline-flex"><Sparkles className="h-3 w-3" />{dataSource === "supabase" ? "Supabase live" : "Mode demo"}</Badge>
          </div>
          <p className="hidden sm:block truncate text-xs text-muted-foreground">{activeBranch.name} · {activeBranch.openHours}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="sm:hidden"><BranchSwitcher compact /></div>
        <div className="hidden sm:block"><BranchSwitcher /></div>
        <div className="relative hidden xl:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input type="search" placeholder="Cari transaksi..." className="glass-input h-9 w-56 pl-9 pr-3 text-sm text-foreground outline-none" />
        </div>
        <ThemeToggle className="h-8 w-8 sm:h-9 sm:w-9" />
        {dataSource === "demo" && (
          <DropdownMenu>
            <DropdownMenuTrigger className="glass-button hidden sm:flex h-9 items-center gap-2 px-3">
              <Crown className="h-4 w-4 text-amber-500 dark:text-amber-300" />
              <span className="text-xs font-semibold text-foreground">Role</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="flex items-center gap-2 text-xs"><Crown className="h-3.5 w-3.5 text-amber-500" />Switch Role (Demo)</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {allRoleKeys.map((role) => {
                const isBuiltIn = (USER_ROLES as readonly string[]).includes(role);
                return (
                  <DropdownMenuItem key={role} onSelect={() => { if (isBuiltIn) setUserRole(role as import("@/lib/auth/rbac").UserRole); }} className={cn("flex items-center gap-2", !isBuiltIn && "opacity-50 pointer-events-none")}>
                    <ShieldCheck className={cn("h-4 w-4", user.role === role ? "text-cyan-500" : "text-muted-foreground")} />
                    <span className="flex-1">{getRoleLabel(role)}</span>
                    {!isBuiltIn && <span className="text-[9px] text-muted-foreground">Custom</span>}
                    {user.role === role && <Sparkles className="h-3.5 w-3.5 text-cyan-500" />}
                  </DropdownMenuItem>);
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <button type="button" aria-label="Notifikasi" className="relative grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-lg border border-border bg-muted/50 text-foreground transition-colors hover:bg-muted">
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-cyan-400 ring-2 ring-background" />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger className="grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 text-[10px] sm:text-[11px] font-bold text-white cursor-pointer outline-none ring-2 ring-offset-2 ring-offset-background ring-transparent transition-shadow hover:ring-primary/40">
            {user.initials}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 sm:w-64">
            <DropdownMenuLabel className="sm:hidden">Akun Saya</DropdownMenuLabel>
            <DropdownMenuSeparator className="sm:hidden" />
            <div className="px-2.5 py-2">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email || "—"}</p>
              <Badge variant="glass" className="mt-2"><ShieldCheck className="h-3 w-3" />{user.roleLabel}</Badge>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/erp-barber/settings"><UserCog className="h-4 w-4" />Profil & PIN 6-Digit</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/erp-barber/settings"><Settings className="h-4 w-4" />Preferensi Sistem</Link></DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleSignOut(); }} className="text-red-600 dark:text-red-300">
              {isSigningOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />} Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
    <AnimatePresence>
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 sm:hidden">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setMobileNavOpen(false)} className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 360, damping: 34 }} className="absolute inset-y-0 left-0 w-[80vw] max-w-xs bg-background border-r border-border shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 text-[11px] font-bold text-white">{user.initials}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{user.roleLabel}</p>
                </div>
              </div>
              <button type="button" aria-label="Tutup navigasi" onClick={() => setMobileNavOpen(false)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border bg-muted/50 text-foreground transition-colors hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  </>);
}