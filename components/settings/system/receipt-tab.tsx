"use client";

import { useState } from "react";
import { ReceiptText, Printer } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { ReceiptConfig } from "./types";

const INITIAL: ReceiptConfig = {
  headerLine1: "BarberX Indonesia",
  headerLine2: "Jl. Sudirman No. 123, Jakarta Selatan",
  footerLine1: "Terima kasih atas kunjungan Anda!",
  footerLine2: "BarberX — Your Style, Our Passion",
  footerLine3: "https://barberx.id",
  paperWidth: "80",
  showLogo: true,
  showQr: false,
};

export function ReceiptTab() {
  const [cfg, setCfg] = useState<ReceiptConfig>(INITIAL);
  const set = <K extends keyof ReceiptConfig>(key: K, val: ReceiptConfig[K]) =>
    setCfg((p) => ({ ...p, [key]: val }));

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <ReceiptText className="h-4 w-4 text-blue-500" /> Header Struk
        </h3>
        <div className="space-y-1.5">
          <Label className="text-[11px]">Baris Header 1 (Nama)</Label>
          <Input value={cfg.headerLine1} onChange={(e) => set("headerLine1", e.target.value)} className="h-10" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[11px]">Baris Header 2 (Alamat)</Label>
          <Input value={cfg.headerLine2} onChange={(e) => set("headerLine2", e.target.value)} className="h-10" />
        </div>
      </section>
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Footer Struk</h3>
        <div className="space-y-1.5">
          <Label className="text-[11px]">Baris Footer 1</Label>
          <Input value={cfg.footerLine1} onChange={(e) => set("footerLine1", e.target.value)} className="h-10" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[11px]">Baris Footer 2</Label>
          <Input value={cfg.footerLine2} onChange={(e) => set("footerLine2", e.target.value)} className="h-10" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[11px]">Baris Footer 3</Label>
          <Input value={cfg.footerLine3} onChange={(e) => set("footerLine3", e.target.value)} className="h-10" />
        </div>
      </section>
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Opsi Cetak</h3>
        <div className="space-y-1.5">
          <Label className="text-[11px]">Lebar Kertas</Label>
          <div className="flex gap-2">
            {(["58", "80"] as const).map((pw) => (
              <button key={pw} type="button" onClick={() => set("paperWidth", pw)}
                className={cn("flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition-all",
                  cfg.paperWidth === pw ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" : "border-white/15 bg-white/5 text-slate-500 hover:bg-white/10 dark:bg-black/20"
                )}>{pw}mm</button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label className="text-xs">Tampilkan Logo</Label>
          <Switch checked={cfg.showLogo} onCheckedChange={(v) => set("showLogo", v)} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label className="text-xs">Tampilkan QR Code</Label>
          <Switch checked={cfg.showQr} onCheckedChange={(v) => set("showQr", v)} />
        </div>
      </section>
      <ReceiptPreview cfg={cfg} />
    </div>
  );
}

function ReceiptPreview({ cfg }: { cfg: ReceiptConfig }) {
  const w = cfg.paperWidth === "58" ? "w-[220px]" : "w-[260px]";
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <Printer className="h-4 w-4 text-emerald-500" /> Preview Struk ({cfg.paperWidth}mm)
      </h3>
      <div className="flex justify-center overflow-x-auto">
        <div className={cn("mx-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-black shadow-inner", w)}>
          <p className="text-center font-bold text-[12px]">{cfg.headerLine1}</p>
          <p className="text-center text-[10px]">{cfg.headerLine2}</p>
          <hr className="my-2 border-dashed border-slate-300" />
          <div className="space-y-1 text-[10px]">
            <div className="flex justify-between"><span>Barber Cut</span><span>Rp 50.000</span></div>
            <div className="flex justify-between"><span>Hair Wash</span><span>Rp 25.000</span></div>
          </div>
          <hr className="my-2 border-dashed border-slate-300" />
          <div className="space-y-0.5 text-[10px]">
            <div className="flex justify-between font-semibold"><span>SUBTOTAL</span><span>Rp 75.000</span></div>
            <div className="flex justify-between"><span>PPN 11%</span><span>Rp 8.250</span></div>
            <hr className="my-1 border-slate-300" />
            <div className="flex justify-between text-[12px] font-bold"><span>TOTAL</span><span>Rp 83.250</span></div>
          </div>
          <hr className="my-2 border-dashed border-slate-300" />
          <p className="text-center text-[10px]">{cfg.footerLine1}</p>
          <p className="text-center text-[10px]">{cfg.footerLine2}</p>
          {cfg.footerLine3 && <p className="text-center text-[10px]">{cfg.footerLine3}</p>}
          {cfg.showQr && <p className="mt-2 text-center text-[8px] text-slate-400">[ QR Code ]</p>}
        </div>
      </div>
    </section>
  );
}
