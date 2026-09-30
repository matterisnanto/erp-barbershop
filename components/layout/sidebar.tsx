"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRightLeft,
  BadgeDollarSign,
  BarChart3,
  Boxes,
  CalendarClock,
  ClipboardCheck,
  Contact,
  Crown,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Package,
  Scissors,
  Settings,
  ShoppingCart,
  Sparkles,
  Store,
  Truck,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useWorkspace } from "@/components/providers/workspace-provider";
import { Badge } from "@/components/ui/badge";
import { canAccessModule, type MenuModule } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Which permission module gates this item. */
  module?: MenuModule;
  badge?: string;
  /** Module not implemented yet — rendered disabled with its target phase. */
  soon?: boolean;
  /**
   * Match the path exactly rather than by prefix. Needed for `/supply-chain`,
   * which would otherwise also light up on its own `purchase-returns` and
   * `stock-transfer` children.
   */
  exact?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const navSections: NavSection[] = [
  {
    title: "Ringkasan",
    items: [
      { label: "Dashboard BI", href: "/erp-barber/dashboard", icon: LayoutDashboard, module: "dashboard" },
      { label: "Company Profile", href: "/company-profile", icon: Store },
    ],
  },
  {
    title: "Operasional",
    items: [
      {
        label: "POS Kasir",
        href: "/erp-barber/pos",
        icon: ShoppingCart,
        module: "pos",
      },
      {
        label: "Purchasing & PO",
        href: "/erp-barber/purchasing/po",
        icon: Truck,
        exact: true,
        module: "supply_chain",
      },
      {
        label: "Retur Pembelian (RTV)",
        href: "/erp-barber/purchasing/rtv",
        icon: Package,
        module: "supply_chain",
      },
      {
        label: "Transfer Stok",
        href: "/erp-barber/purchasing/transfer",
        icon: ArrowRightLeft,
        module: "supply_chain",
      },
      {
        label: "Inventory",
        href: "/erp-barber/inventory",
        icon: Boxes,
        module: "inventory",
      },
    ],
  },
  {
    title: "Human Capital",
    items: [
      {
        label: "Absensi GPS",
        href: "/erp-barber/attendance",
        icon: MapPin,
        module: "hrm",
      },
      {
        label: "Payroll & Komisi",
        href: "/erp-barber/payroll",
        icon: CalendarClock,
        module: "hrm",
      },
      {
        label: "Barber Portal",
        href: "/erp-barber/barber",
        icon: Scissors,
        module: "barber_portal",
      },
      {
        label: "Manajemen Karyawan",
        href: "/erp-barber/employees",
        icon: UserCog,
        module: "hrm",
      },
    ],
  },
  {
    title: "Keuangan & CRM",
    items: [
      {
        label: "Finance & Akuntansi",
        href: "/erp-barber/finance/coa",
        icon: Wallet,
        module: "finance",
      },
      {
        label: "Manajemen Aset",
        href: "/erp-barber/assets",
        icon: BadgeDollarSign,
        module: "assets",
      },
      {
        label: "CRM & Membership",
        href: "/erp-barber/crm/customers",
        icon: Contact,
        module: "crm",
      },
      {
        label: "Quality Control",
        href: "/erp-barber/qc/inspections",
        icon: ClipboardCheck,
        module: "quality_control",
      },
      {
        label: "Executive Report",
        href: "/erp-barber/executive",
        icon: BarChart3,
        module: "reports",
      },
    ],
  },
  {
    title: "Pengaturan",
    items: [
      {
        label: "Cabang & Outlet",
        href: "/erp-barber/branches",
        icon: Store,
        module: "settings",
      },
      {
        label: "Pengguna & Role",
        href: "/erp-barber/users",
        icon: Users,
        module: "settings",
      },
      {
        label: "Preferensi Sistem",
        href: "/erp-barber/settings",
        icon: Settings,
        exact: true,
        module: "settings",
      },
    ],
  },
];

interface SidebarContentProps {
  onNavigate?: () => void;
}

export function SidebarContent({ onNavigate }: SidebarContentProps) {
  const pathname = usePathname();
  const { user, dataSource, permissionMatrix } = useWorkspace();

  // Hide modules the signed-in role cannot open via the dynamic permission matrix.
  const visibleSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          item.href === "/company-profile" ||
          !item.module ||
          canAccessModule(user.role, item.href) ||
          (permissionMatrix[user.role] ?? []).includes(item.module),
      ),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <div className="flex h-full flex-col gap-6 p-5">
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-3 py-3 backdrop-blur-md transition-colors hover:bg-white/20 dark:border-white/10 dark:bg-black/20"
      >
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg shadow-cyan-500/25">
          <Scissors className="h-5 w-5" strokeWidth={2.1} />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            BarberX ERP
          </span>
          <span className="block text-[11px] text-slate-600 dark:text-slate-400">
            Multi-Branch Suite v4.0
          </span>
        </span>
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto pr-1">
        {visibleSections.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-500">
              {section.title}
            </p>
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/erp-barber/dashboard" || item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

              if (item.soon) {
                return (
                  <span
                    key={item.href}
                    aria-disabled="true"
                    title={`Modul ${item.label} akan tersedia pada ${item.badge}`}
                    className="glass-nav-item cursor-not-allowed opacity-60"
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge ? (
                      <Badge variant="glass" className="px-1.5 py-0 text-[10px]">
                        {item.badge}
                      </Badge>
                    ) : null}
                  </span>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "glass-nav-item",
                    isActive && "glass-nav-item-active",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  <span className="flex-1 truncate">{item.label}</span>
                  {isActive ? (
                    <Sparkles className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-300" />
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="glass-card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            <Crown className="h-4 w-4 text-amber-500 dark:text-amber-300" />
            Akses Anda
          </span>
          <Badge variant={dataSource === "supabase" ? "success" : "warning"}>
            {dataSource === "supabase" ? "Live" : "Demo"}
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300/80">
          {user.roleLabel} · RLS membatasi data ke cabang Anda secara otomatis.
        </p>
        <Link
          href="/company-profile"
          onClick={onNavigate}
          className="glass-button flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
        >
          <LifeBuoy className="h-3.5 w-3.5" />
          Lihat Company Profile
        </Link>
      </div>
    </div>
  );
}

/** Frosted-glass sidebar for desktop, rendered inside a drawer on mobile. */
export function Sidebar() {
  return (
    <aside className="glass-panel sticky top-3 hidden h-[calc(100dvh-1.5rem)] w-72 shrink-0 overflow-hidden lg:block">
      <SidebarContent />
    </aside>
  );
}
