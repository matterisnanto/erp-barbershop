"use client";

import { motion } from "framer-motion";
import { Settings, Building, ReceiptText, Globe, Bell, Palette } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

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

export function SettingsPageClient() {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={up} className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          <Settings className="h-5 w-5 text-cyan-500" /> Preferensi Sistem
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Pengaturan umum BarberX ERP: konfigurasi global, notifikasi, dan tampilan.</p>
      </motion.div>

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
    </motion.div>
  );
}