"use client";

import { Clock3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PEAK_HOURS } from "@/lib/bi-demo-data";

export function heatColor(l: number): string {
  if (l >= 90) return "bg-red-500/90 text-white";
  if (l >= 75) return "bg-orange-500/80 text-white";
  if (l >= 55) return "bg-amber-400/70 text-amber-950";
  if (l >= 35) return "bg-emerald-400/60 text-emerald-950";
  return "bg-white/20 text-slate-700 dark:text-slate-300";
}

export function PeakHoursHeatmap() {
  return (
    <Card className="glass-card h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
          <Clock3 className="h-4 w-4 text-amber-500" />
          Heatmap Jam Sibuk
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-[11px] text-slate-500">
          Intensitas antrian per jam • <span className="font-medium text-slate-700 dark:text-slate-300">Merah = peak hour</span>
        </p>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
          {PEAK_HOURS.map((ph) => (
            <div
              key={ph.hour}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl px-1 py-2.5 text-center transition-all hover:scale-105",
                heatColor(ph.load)
              )}
            >
              <span className="text-[10px] font-bold tabular-nums">{ph.hour}:00</span>
              <span className="mt-0.5 text-lg font-black tabular-nums">{ph.load}</span>
              <span className="text-[8px] opacity-70">antrian</span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[9px] text-slate-500">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-white/20" /> Rendah</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-400/60" /> Normal</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-amber-400/70" /> Sibuk</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-red-500/90" /> Peak</span>
        </div>
      </CardContent>
    </Card>
  );
}
