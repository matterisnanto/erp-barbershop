"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Settings, Building, ReceiptText, Globe, Bell, Palette, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PinPolicySettings } from "@/components/pin-policy/pin-policy-settings";
import { cn } from "@/lib/utils";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface SettingItem {
  icon: typeof Building; label: string; value: string; description: string;
}

const GENERAL: SettingItem[] = [
  { icon: Building, label: "Nama Perusahaan", value: "BarberX Indonesia", description: "Nama legal yang tampil di header receipt dan laporan." },
  { icon: Globe, label: "Default Timezone", value: "Asia/Jakarta (WIB)", description: "Zona waktu default untuk seluruh modul ERP." },
  { icon: Palette, label: "Tema Default", value: "Dark Mode (Auto)", description: "Tema antarmuka default mengikuti sistem operasi." },
  { icon: ReceiptText, label: "Tax Rate", value: "PPN 11%", description: "Pajak pertambahan nilai default untuk transaksi retail." },
];

const NOTIFY: SettingItem[] = [
  { icon: Bell, label: "Low Stock Alert", value: "Aktif", description: "Notifikasi otomatis saat stok consumable di bawah minimum." },
  { icon: Bell, label: "Daily Revenue Report", value: "Aktif (21:00 WIB)", description: "Rekap pendapatan harian dikirim ke email area manager." },
  { icon: Bell, label: "Fraud Alert", value: "Aktif", description: "Notifikasi instan untuk void/refund/diskon abnormal." },
];
function SettingCard({ item }: { item: SettingItem }) {
  const Icon = item.icon;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 dark:bg-white/5">
        <Icon className="h-4 w-4 text-slate-400" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</p>
          <Badge variant="cyan" className="shrink-0 text-[10px]">{item.value}</Badge>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.description}</p>
      </div>
    </div>
  );
}

type SettingsTab = "general" | "pin";

export function SettingsPageClient() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");

  const tabs: { key: SettingsTab; label: string; icon: typeof Settings }[] = [
    { key: "general", label: "Preferensi Umum", icon: Settings },
    { key: "pin", label: "Otorisasi PIN & Keamanan Data", icon: ShieldCheck },
  ];

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      <motion.div variants={up} className="space-y-1">
        <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          <Settings className="h-5 w-5 text-cyan-500" /> Pengaturan Sistem
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Pengaturan umum BarberX ERP: konfigurasi global, keamanan, notifikasi, dan tampilan.</p>
      </motion.div>

      {/* Tab Bar */}
      <motion.div variants={up} className="-mx-3 flex gap-1 overflow-x-auto rounded-xl border border-white/15 bg-white/5 p-1 px-3 sm:mx-0 sm:px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={cn("flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
                activeTab === tab.key ? "border border-cyan-400/30 bg-cyan-400/15 text-cyan-700 dark:text-cyan-300"
                  : "text-slate-500 hover:bg-white/10 hover:text-slate-700 dark:hover:text-slate-300")}>
              <Icon className="h-4 w-4" />{tab.label}
            </button>
          );
        })}
      </motion.div>

      {/* Tab Content */}
      {activeTab === "general" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <motion.div variants={up} className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Building className="h-4 w-4 text-violet-500" /> Umum
            </h2>
            <Card className="glass-card"><CardContent className="p-4 space-y-3">
              {GENERAL.map((s) => <SettingCard key={s.label} item={s} />)}
            </CardContent></Card>
          </motion.div>

          <motion.div variants={up} className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Bell className="h-4 w-4 text-amber-500" /> Notifikasi
            </h2>
            <Card className="glass-card"><CardContent className="p-4 space-y-3">
              {NOTIFY.map((s) => <SettingCard key={s.label} item={s} />)}
            </CardContent></Card>
          </motion.div>
        </div>
      )}

      {activeTab === "pin" && (
        <motion.div variants={up}>
          <PinPolicySettings />
        </motion.div>
      )}
    </motion.div>
  );
}