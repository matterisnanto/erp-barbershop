"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Settings, Building2, ShoppingCart, ReceiptText,
  ShieldCheck, Printer, Cloud, Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PinPolicySettings } from "@/components/pin-policy/pin-policy-settings";
import { BusinessProfileTab } from "@/components/settings/system/business-profile-tab";
import { PosTaxTab } from "@/components/settings/system/pos-tax-tab";
import { ReceiptTab } from "@/components/settings/system/receipt-tab";
import { PrinterEdcTab } from "@/components/settings/system/printer-edc-tab";
import { BackupSyncTab } from "@/components/settings/system/backup-sync-tab";
import { cn } from "@/lib/utils";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

type SettingsTab = "business" | "pos" | "receipt" | "pin" | "printer" | "backup";

const TABS: { key: SettingsTab; label: string; icon: typeof Settings }[] = [
  { key: "business", label: "Profil Bisnis", icon: Building2 },
  { key: "pos", label: "POS & Pajak", icon: ShoppingCart },
  { key: "receipt", label: "Struk", icon: ReceiptText },
  { key: "pin", label: "PIN Supervisor", icon: ShieldCheck },
  { key: "printer", label: "Printer & EDC", icon: Printer },
  { key: "backup", label: "Backup & Sync", icon: Cloud },
];

export function SettingsPageClient() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("business");

  return (
    <div className="overflow-x-hidden">
      {/* ── Header ───────────────────────────────────────────── */}
      <motion.div variants={up} initial="hidden" animate="show" className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <Settings className="h-5 w-5 text-cyan-500" /> Pengaturan Sistem
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Konfigurasi global BarberX ERP: profil, POS, struk, keamanan, dan perangkat.
          </p>
        </div>
        <Button variant="primary" className="h-10 sm:h-11 shrink-0 gap-2 text-xs sm:text-sm">
          <Save className="h-4 w-4" /> Simpan Perubahan
        </Button>
      </motion.div>

      {/* ── Tab Navigation ───────────────────────────────────── */}
      <motion.div variants={up} initial="hidden" animate="show" className="mt-4">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-white/10 pb-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-all",
                  activeTab === tab.key
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-slate-500 hover:bg-white/10 hover:text-slate-700 dark:hover:text-slate-300"
                )}>
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />{tab.label}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* ── Tab Content ──────────────────────────────────────── */}
      <motion.div variants={stagger} initial="hidden" animate="show" className="mt-4 space-y-4">
        {activeTab === "business" && (
          <motion.div variants={up}><BusinessProfileTab /></motion.div>
        )}
        {activeTab === "pos" && (
          <motion.div variants={up}><PosTaxTab /></motion.div>
        )}
        {activeTab === "receipt" && (
          <motion.div variants={up}><ReceiptTab /></motion.div>
        )}
        {activeTab === "pin" && (
          <motion.div variants={up}><PinPolicySettings /></motion.div>
        )}
        {activeTab === "printer" && (
          <motion.div variants={up}><PrinterEdcTab /></motion.div>
        )}
        {activeTab === "backup" && (
          <motion.div variants={up}><BackupSyncTab /></motion.div>
        )}
      </motion.div>

      {/* ── Mobile Sticky Save (visible only on small screens) ─ */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-white/80 p-3 backdrop-blur-xl sm:hidden dark:bg-black/60">
        <Button variant="primary" className="h-11 w-full gap-2 text-sm">
          <Save className="h-4 w-4" /> Simpan Perubahan
        </Button>
      </div>
      {/* Spacer so content doesn't hide behind sticky button on mobile */}
      <div className="h-16 sm:hidden" />
    </div>
  );
}