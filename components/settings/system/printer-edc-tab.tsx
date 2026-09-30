"use client";

import { useState } from "react";
import { Printer, Cpu } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { PrinterConfig } from "./types";

const INITIAL: PrinterConfig = {
  printerName: "Epson TM-T82",
  printerIp: "192.168.1.100",
  autoPrint: true,
  edcEnabled: false,
  edcPort: "COM3",
};

export function PrinterEdcTab() {
  const [cfg, setCfg] = useState<PrinterConfig>(INITIAL);
  const set = <K extends keyof PrinterConfig>(key: K, val: PrinterConfig[K]) =>
    setCfg((p) => ({ ...p, [key]: val }));

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-4 dark:bg-black/20">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Printer className="h-4 w-4 text-emerald-500" /> Printer Thermal
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-[11px]">Nama Printer</Label>
            <Input value={cfg.printerName} onChange={(e) => set("printerName", e.target.value)} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px]">IP Address Printer</Label>
            <Input value={cfg.printerIp} onChange={(e) => set("printerIp", e.target.value)} placeholder="192.168.x.x" className="h-10" />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <Label className="text-xs">Auto Print Struk</Label>
            <p className="text-[11px] text-slate-500">Cetak otomatis setelah pembayaran</p>
          </div>
          <Switch checked={cfg.autoPrint} onCheckedChange={(v) => set("autoPrint", v)} />
        </div>
        <button type="button" className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-white/10 dark:bg-black/20 dark:text-slate-300 dark:hover:bg-white/10">
          🖨️ Test Koneksi Printer
        </button>
      </section>

      <section className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-4 dark:bg-black/20">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-500/10"><Cpu className="h-4 w-4 text-blue-500" /></div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">EDC / Card Reader</p>
              <p className="text-[11px] text-slate-500">Terminal pembayaran kartu</p>
            </div>
          </div>
          <Switch checked={cfg.edcEnabled} onCheckedChange={(v) => set("edcEnabled", v)} />
        </div>
        {cfg.edcEnabled && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
            <div className="space-y-1.5">
              <Label className="text-[11px]">Port EDC</Label>
              <Input value={cfg.edcPort} onChange={(e) => set("edcPort", e.target.value)} placeholder="COM3 / USB" className="h-10" />
            </div>
            <div className="flex items-end">
              <button type="button" className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-white/10 dark:bg-black/20 dark:text-slate-300">
                🔌 Test Koneksi EDC
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
