"use client";

import { useState } from "react";
import { Cloud, HardDrive, RefreshCcw, Download, Upload, CheckCircle2, AlertTriangle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import type { BackupSyncConfig } from "./types";

const INITIAL: BackupSyncConfig = {
  lastBackup: "2024-12-15 21:30",
  lastSync: "2024-12-15 21:45",
  autoSync: true,
  syncInterval: 15,
};

function StatusBadge({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className={`flex items-center gap-2 rounded-xl border p-3 ${ok ? "border-emerald-400/20 bg-emerald-500/5" : "border-amber-400/20 bg-amber-500/5"}`}>
      {ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</p>
        <p className="text-[10px] text-slate-500">{ok ? "Terhubung" : "Offline"}</p>
      </div>
    </div>
  );
}

export function BackupSyncTab() {
  const [cfg, setCfg] = useState<BackupSyncConfig>(INITIAL);
  const set = <K extends keyof BackupSyncConfig>(key: K, val: BackupSyncConfig[K]) =>
    setCfg((p) => ({ ...p, [key]: val }));

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-4 dark:bg-black/20">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Cloud className="h-4 w-4 text-cyan-500" /> Status Sinkronisasi
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <StatusBadge label="Supabase Cloud" ok={true} />
          <StatusBadge label="Dexie.js Local" ok={true} />
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Label className="text-xs">Sinkronisasi Otomatis</Label>
            <Switch checked={cfg.autoSync} onCheckedChange={(v) => set("autoSync", v)} />
          </div>
          {cfg.autoSync && (
            <div className="max-w-[200px] space-y-1.5">
              <Label className="text-[11px]">Interval (menit)</Label>
              <Input type="number" value={cfg.syncInterval} onChange={(e) => set("syncInterval", Number(e.target.value))} min={1} className="h-10" />
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-4 dark:bg-black/20">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <HardDrive className="h-4 w-4 text-violet-500" /> Backup & Restore
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="rounded-lg bg-white/5 p-3 dark:bg-black/10">
            <p className="text-[10px] text-slate-500">Last Backup</p>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{cfg.lastBackup}</p>
          </div>
          <div className="rounded-lg bg-white/5 p-3 dark:bg-black/10">
            <p className="text-[10px] text-slate-500">Last Sync</p>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{cfg.lastSync}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button variant="outline" className="gap-2 text-xs">
            <Download className="h-3.5 w-3.5" /> Backup Database Local
          </Button>
          <Button variant="outline" className="gap-2 text-xs">
            <Upload className="h-3.5 w-3.5" /> Restore Data
          </Button>
        </div>
        <Button variant="outline" className="w-full gap-2 text-xs">
          <RefreshCcw className="h-3.5 w-3.5" /> Force Sync Sekarang
        </Button>
      </section>
    </div>
  );
}
