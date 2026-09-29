"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Landmark, Wrench, CalendarClock, TrendingDown } from "lucide-react";

import { Card } from "@/components/ui/card";
import { AssetRegister } from "@/components/assets/asset-register";
import { DepreciationPanel } from "@/components/assets/depreciation-panel";
import { MaintenanceCalendar } from "@/components/assets/maintenance-calendar";
import { DEMO_ASSETS } from "@/lib/assets/demo";
import { formatRupiah } from "@/lib/utils";
import { cn } from "@/lib/utils";

const fv: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } } };

type Tab = "REGISTER" | "DEPRECIATION" | "MAINTENANCE";

export function AssetsPageClient() {
  const [tab, setTab] = useState<Tab>("REGISTER");

  const totalPurchase = DEMO_ASSETS.reduce((s, a) => s + a.purchasePrice, 0);
  const totalCurrent = DEMO_ASSETS.reduce((s, a) => s + a.currentValue, 0);
  const totalDepr = DEMO_ASSETS.reduce((s, a) => s + a.accumulatedDepreciation, 0);

  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          <Landmark className="h-5 w-5 text-cyan-600 dark:text-cyan-300" />
          Manajemen Aset
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Tracking aset fisik per cabang, penyusutan garis lurus, dan kalender maintenance.</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        <Card className="glass-card p-3">
          <span className="text-[11px] font-medium text-slate-500">Total Nilai Beli</span>
          <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-white">{formatRupiah(totalPurchase)}</p>
          <span className="text-[10px] text-slate-500">{DEMO_ASSETS.length} aset aktif</span>
        </Card>
        <Card className="glass-card p-3">
          <span className="text-[11px] font-medium text-slate-500">Nilai Buku Saat Ini</span>
          <p className="mt-1 text-base font-bold tabular-nums text-cyan-600 dark:text-cyan-400">{formatRupiah(totalCurrent)}</p>
          <span className="text-[10px] text-slate-500">Setelah penyusutan</span>
        </Card>
        <Card className="glass-card p-3">
          <span className="text-[11px] font-medium text-slate-500">Akumulasi Penyusutan</span>
          <p className="mt-1 text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">{formatRupiah(totalDepr)}</p>
          <span className="text-[10px] text-slate-500">Total depresiasi</span>
        </Card>
      </div>

      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0">
        {[{ id: "REGISTER" as Tab, label: "Register Aset", icon: Wrench }, { id: "DEPRECIATION" as Tab, label: "Penyusutan", icon: TrendingDown }, { id: "MAINTENANCE" as Tab, label: "Maintenance", icon: CalendarClock }].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn("flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all", tab === t.id ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30" : "glass-button text-slate-700 dark:text-slate-300")}>
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === "REGISTER" && <AssetRegister />}
      {tab === "DEPRECIATION" && <DepreciationPanel />}
      {tab === "MAINTENANCE" && <MaintenanceCalendar />}
    </motion.div>
  );
}
