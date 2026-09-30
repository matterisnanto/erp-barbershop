"use client";

import { useState } from "react";
import { ShoppingCart, Percent, DollarSign } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { PosTaxConfig } from "./types";

const INITIAL: PosTaxConfig = {
  taxEnabled: true,
  taxRate: 11,
  taxLabel: "PPN",
  serviceChargeEnabled: true,
  serviceChargeRate: 5,
};

export function PosTaxTab() {
  const [cfg, setCfg] = useState<PosTaxConfig>(INITIAL);
  const set = <K extends keyof PosTaxConfig>(key: K, val: PosTaxConfig[K]) =>
    setCfg((p) => ({ ...p, [key]: val }));

  return (
    <div className="space-y-5">
      {/* Tax Settings */}
      <section className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-4 dark:bg-black/20">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-amber-500/10"><Percent className="h-4 w-4 text-amber-500" /></div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Pajak (PB1/VAT)</p>
              <p className="text-[11px] text-slate-500">Pajak pertambahan nilai transaksi</p>
            </div>
          </div>
          <Switch checked={cfg.taxEnabled} onCheckedChange={(v) => set("taxEnabled", v)} />
        </div>
        {cfg.taxEnabled && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
            <div className="space-y-1.5">
              <Label className="text-[11px]">Label Pajak</Label>
              <Input value={cfg.taxLabel} onChange={(e) => set("taxLabel", e.target.value)} placeholder="PPN / PB1" className="h-10" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">Tarif Pajak (%)</Label>
              <Input type="number" value={cfg.taxRate} onChange={(e) => set("taxRate", Number(e.target.value))} min={0} max={100} className="h-10" />
            </div>
          </div>
        )}
      </section>

      {/* Service Charge */}
      <section className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-4 dark:bg-black/20">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-500/10"><DollarSign className="h-4 w-4 text-cyan-500" /></div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Biaya Layanan</p>
              <p className="text-[11px] text-slate-500">Service charge otomatis per transaksi</p>
            </div>
          </div>
          <Switch checked={cfg.serviceChargeEnabled} onCheckedChange={(v) => set("serviceChargeEnabled", v)} />
        </div>
        {cfg.serviceChargeEnabled && (
          <div className="pt-2 border-t border-white/10">
            <div className="max-w-[200px] space-y-1.5">
              <Label className="text-[11px]">Tarif Layanan (%)</Label>
              <Input type="number" value={cfg.serviceChargeRate} onChange={(e) => set("serviceChargeRate", Number(e.target.value))} min={0} max={100} className="h-10" />
            </div>
          </div>
        )}
      </section>

      {/* POS General */}
      <section className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-3 dark:bg-black/20">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <ShoppingCart className="h-4 w-4 text-emerald-500" /> Preferensi POS
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-[11px]">Default Diskon Maksimal (%)</Label>
            <Input type="number" defaultValue={20} min={0} max={100} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px]">Batas Void Transaksi (menit)</Label>
            <Input type="number" defaultValue={30} min={1} className="h-10" />
          </div>
        </div>
      </section>
    </div>
  );
}
