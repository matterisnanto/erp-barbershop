import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Scissors } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <Link href="/company-profile" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg shadow-cyan-500/25">
            <Scissors className="h-5 w-5" strokeWidth={2.1} />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              BarberX ERP
            </span>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-600 dark:text-slate-400">
              Staff Access
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/company-profile"
            className="glass-button hidden h-10 items-center gap-2 px-3 text-xs font-semibold text-slate-900 dark:text-white sm:flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Company Profile
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        {children}
      </main>

      <footer className="px-4 py-5 text-center text-xs text-slate-600 dark:text-slate-400">
        © {new Date().getFullYear()} BarberX ERP · Multi-branch barbershop
        management
      </footer>
    </div>
  );
}
