"use client";

import React, { useState } from "react";
import { Clock3, Flame, Users, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PEAK_HOURS, type PeakHour } from "@/lib/bi-demo-data";

export function heatCategory(load: number): { label: string; bgClass: string; badgeClass: string } {
  if (load >= 75) {
    return {
      label: "Peak Hour",
      bgClass: "bg-cyan-500 dark:bg-cyan-500 border-cyan-400 shadow-md shadow-cyan-500/25 ring-2 ring-cyan-400/40",
      badgeClass: "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
    };
  }
  if (load >= 55) {
    return {
      label: "Ramai",
      bgClass: "bg-amber-400/80 dark:bg-amber-400/70 border-amber-400/80",
      badgeClass: "bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30",
    };
  }
  if (load >= 35) {
    return {
      label: "Sedang",
      bgClass: "bg-emerald-400/60 dark:bg-emerald-400/50 border-emerald-400/60",
      badgeClass: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    };
  }
  return {
    label: "Sepi",
    bgClass: "bg-white/20 dark:bg-slate-800/60 border-white/20 dark:border-white/10",
    badgeClass: "bg-slate-500/20 text-slate-600 dark:text-slate-300 border-slate-500/30",
  };
}

export function PeakHoursHeatmap() {
  const defaultPeak = PEAK_HOURS.find((p) => p.load === 100) || PEAK_HOURS[10];
  const [activeHour, setActiveHour] = useState<PeakHour>(defaultPeak);

  const activeNextHour = String(Number(activeHour.hour) + 1).padStart(2, "0");
  const activeCat = heatCategory(activeHour.load);

  return (
    <Card className="glass-card w-full rounded-2xl border border-white/20 dark:border-white/10 bg-white/10 dark:bg-black/30 p-3.5 sm:p-6 shadow-xl backdrop-blur-md space-y-3 sm:space-y-4 overflow-hidden">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 pb-1 border-b border-white/10">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-500 shrink-0" />
            <h3 className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
              Analisis Jam Sibuk / Peak Hours
            </h3>
          </div>
          <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
            Distribusi tingkat kepadatan kunjungan pelanggan berdasarkan jam operasional
          </p>
        </div>
        <Badge className="w-fit shrink-0 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-[10px] sm:text-xs font-semibold flex items-center gap-1.5 shadow-sm">
          <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-orange-500 animate-pulse" />
          Peak: 16.00 - 19.00
        </Badge>
      </div>

      {/* Interactive Tooltip Banner */}
      <div className="min-h-[40px] rounded-xl border border-white/10 bg-white/5 dark:bg-white/5 p-2 sm:p-2.5 backdrop-blur-sm transition-all flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-[11px] sm:text-xs">
        <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
          <Info className="h-4 w-4 text-cyan-500 shrink-0" />
          <span>
            Jam <strong className="text-cyan-600 dark:text-cyan-300">[{activeHour.hour}.00 - {activeNextHour}.00]</strong>:{" "}
            <strong className="text-slate-900 dark:text-white">{activeHour.load} Pelanggan</strong>
          </span>
        </div>
        <Badge className={cn("px-2.5 py-0.5 rounded-full text-[11px] font-semibold border", activeCat.badgeClass)}>
          Kategori: {activeCat.label}
        </Badge>
      </div>
      {/* Responsive Heatmap Bar Visualizer Container */}
      <div className="w-full overflow-x-auto no-scrollbar pb-2 pt-1">
        <div className="h-[180px] sm:h-[260px] w-full min-w-[400px] sm:min-w-full flex flex-col justify-between pt-2 sm:pt-4">
          {/* Bar Chart Area */}
          <div className="flex-1 flex items-end justify-between gap-1 sm:gap-1.5 px-0.5 border-b border-white/10 pb-2">
            {PEAK_HOURS.map((ph) => {
              const cat = heatCategory(ph.load);
              const isSelected = activeHour.hour === ph.hour;
              const heightPercent = Math.max(16, (ph.load / 100) * 100);

              return (
                <div
                  key={ph.hour}
                  onMouseEnter={() => setActiveHour(ph)}
                  onClick={() => setActiveHour(ph)}
                  className="flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
                >
                  <span
                    className={cn(
                      "text-[10px] sm:text-xs font-bold tabular-nums transition-transform duration-200 mb-1",
                      isSelected
                        ? "text-cyan-600 dark:text-cyan-300 scale-110 font-extrabold"
                        : "text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white"
                    )}
                  >
                    {ph.load}
                  </span>

                  <div className="w-full flex justify-center items-end h-[110px] sm:h-[180px]">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={cn(
                        "w-full max-w-[28px] sm:max-w-[44px] rounded-t-lg sm:rounded-t-xl border transition-all duration-200 flex items-center justify-center",
                        cat.bgClass,
                        isSelected
                          ? "scale-105 shadow-lg shadow-cyan-500/30 z-10 ring-2 ring-cyan-400"
                          : "opacity-85 group-hover:opacity-100 group-hover:scale-[1.03]"
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* X-Axis Hour Labels */}
          <div className="flex items-center justify-between gap-1 sm:gap-1.5 px-0.5 pt-2">
            {PEAK_HOURS.map((ph) => {
              const isSelected = activeHour.hour === ph.hour;
              const hourNum = Number(ph.hour);
              const showOnMobile = hourNum % 2 === 0;
              return (
                <div
                  key={ph.hour}
                  onClick={() => setActiveHour(ph)}
                  className={cn(
                    "flex-1 text-center text-[9px] sm:text-xs tabular-nums cursor-pointer transition-colors",
                    !showOnMobile && "hidden sm:block",
                    isSelected
                      ? "font-bold text-cyan-600 dark:text-cyan-300"
                      : "text-muted-foreground hover:text-slate-900 dark:hover:text-white font-medium"
                  )}
                >
                  {ph.hour}.00
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Color Density Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-white/10 text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
          <Users className="h-3.5 w-3.5 text-cyan-500" /> Legend Kepadatan:
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-white/20 bg-white/20 dark:bg-slate-800/60 inline-block" />
            <span>Sepi (0–34%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-emerald-400/60 bg-emerald-400/60 dark:bg-emerald-400/50 inline-block" />
            <span>Sedang (35–54%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-amber-400/80 bg-amber-400/80 dark:bg-amber-400/70 inline-block" />
            <span>Ramai (55–74%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm shadow-sm bg-cyan-500 inline-block" />
            <span className="font-semibold text-cyan-600 dark:text-cyan-400">Peak Hour (75–100%)</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
