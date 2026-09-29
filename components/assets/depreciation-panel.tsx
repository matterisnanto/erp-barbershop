"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { TrendingDown } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_ASSETS, generateDepreciationSchedule } from "@/lib/assets/demo";
import { formatRupiah } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Asset } from "@/lib/assets/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export function DepreciationPanel({ asset }: { asset?: Asset }) {
  const [selectedId, setSelectedId] = useState<string>(asset?.id ?? DEMO_ASSETS[0].id);
  const selected = DEMO_ASSETS.find((a) => a.id === selectedId) ?? DEMO_ASSETS[0];
  const schedule = generateDepreciationSchedule(selected);

  const currentMonthIdx = selected.ageMonths - 1;
  const visibleLines = schedule.lines.slice(Math.max(0, currentMonthIdx - 1), currentMonthIdx + 11);

  return (
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingDown className="h-4 w-4 text-cyan-500" />
            Jadwal Penyusutan Garis Lurus
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="glass-input w-full text-sm">
            {DEMO_ASSETS.map((a) => <option key={a.id} value={a.id}>{a.assetNumber} — {a.name}</option>)}
          </select>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <InfoBox label="Harga Beli" value={formatRupiah(schedule.purchasePrice)} />
            <InfoBox label="Salvage Value" value={formatRupiah(schedule.salvageValue)} />
            <InfoBox label="Umur Ekonomis" value={`${schedule.usefulLifeMonths} bulan`} />
            <InfoBox label="Depresiasi/Bulan" value={formatRupiah(schedule.monthlyDepreciation)} highlight />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[10px] sm:text-[11px]">
              <thead>
                <tr className="border-b border-white/10 text-slate-500">
                  <th className="py-1.5 px-2 sm:px-3 text-left font-medium">Bulan</th>
                  <th className="py-1.5 px-2 sm:px-3 text-right font-medium">Nilai Awal</th>
                  <th className="py-1.5 px-2 sm:px-3 text-right font-medium">Penyusutan</th>
                  <th className="py-1.5 px-2 sm:px-3 text-right font-medium">Nilai Akhir</th>
                  <th className="py-1.5 px-2 sm:px-3 text-right font-medium">Akumulasi</th>
                </tr>
              </thead>
              <tbody>
                {visibleLines.map((line, i) => {
                  const isCurrent = i === Math.min(1, visibleLines.length - 1);
                  return (
                    <tr key={line.month} className={cn("border-b border-white/5", isCurrent && "bg-cyan-500/10")}>
                      <td className="py-1.5 px-2 sm:px-3 font-mono text-slate-700 dark:text-slate-300">{line.month}</td>
                      <td className="py-1.5 px-2 sm:px-3 text-right tabular-nums">{formatRupiah(line.openingValue)}</td>
                      <td className="py-1.5 px-2 sm:px-3 text-right tabular-nums text-red-500">-{formatRupiah(line.depreciation)}</td>
                      <td className="py-1.5 px-2 sm:px-3 text-right tabular-nums font-medium">{formatRupiah(line.closingValue)}</td>
                      <td className="py-1.5 px-2 sm:px-3 text-right tabular-nums text-slate-500">{formatRupiah(line.accumulated)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-slate-500">Menampilkan bulan {Math.max(1, currentMonthIdx)} — {Math.min(currentMonthIdx + 11, schedule.usefulLifeMonths)} dari {schedule.usefulLifeMonths} bulan total.</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function InfoBox({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return <div className="glass-card p-2">
    <p className="text-[10px] text-slate-500">{label}</p>
    <p className={cn("text-xs font-semibold tabular-nums", highlight ? "text-cyan-600 dark:text-cyan-400" : "text-slate-900 dark:text-white")}>{value}</p>
  </div>;
}
