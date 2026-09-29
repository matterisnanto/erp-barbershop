"use client";

import React, { useState } from "react";
import { CalendarDays, Clock3, Flame, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DAYS_OF_WEEK,
  OPERATING_HOURS,
  HEATMAP_2D_MATRIX,
  type MatrixCellData,
} from "@/lib/bi-demo-data";

export function PeakHoursMatrix() {
  const [activeCell, setActiveCell] = useState<MatrixCellData | null>(null);

  const getIntensityClass = (load: number) => {
    if (load <= 15) {
      return "bg-muted/30 border-transparent text-slate-400 dark:text-slate-500 hover:border-slate-400/50";
    }
    if (load <= 40) {
      return "bg-primary/20 text-primary border-primary/30 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/30 hover:border-cyan-400";
    }
    if (load <= 75) {
      return "bg-primary/50 text-primary-foreground border-primary/50 dark:bg-cyan-500/50 dark:text-white dark:border-cyan-400/50 hover:border-cyan-300";
    }
    return "bg-primary text-primary-foreground font-bold shadow-md dark:bg-cyan-500 dark:text-slate-950 dark:border-cyan-300 shadow-cyan-500/20 hover:scale-110 z-10";
  };

  return (
    <Card className="glass-card w-full">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 gap-2">
        <CardTitle className="text-sm sm:text-base font-semibold flex items-center gap-2 text-slate-900 dark:text-white">
          <Clock3 className="h-4.5 w-4.5 text-orange-500 shrink-0" />
          Peak Hours Heatmap (Matriks Jam Sibuk 2D)
        </CardTitle>
        <Badge variant="glass" className="w-fit gap-1 text-[11px] font-normal">
          <Flame className="h-3 w-3 text-orange-500" /> Matriks 7 Hari × 14 Jam
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <div className="min-h-[46px] rounded-xl border border-white/10 bg-white/5 p-2.5 backdrop-blur-sm transition-all flex items-center justify-between">
          {activeCell ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                <CalendarDays className="h-4 w-4 text-cyan-500 shrink-0" />
                <span>
                  Hari <strong className="text-cyan-600 dark:text-cyan-300">{activeCell.day}</strong>, Jam{" "}
                  <strong className="text-cyan-600 dark:text-cyan-300">{activeCell.hour} - {activeCell.hourEnd}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 text-slate-700 dark:text-slate-200">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-emerald-500" />
                  <strong>{activeCell.customers}</strong> Pelanggan
                </span>
                <span>•</span>
                <span><strong>{activeCell.transactions}</strong> Transaksi</span>
                <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums", activeCell.load > 75 ? "bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/30" : "bg-cyan-500/20 text-cyan-600 dark:text-cyan-300")}>
                  Intensitas {activeCell.load}%
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Clock3 className="h-4 w-4 text-amber-500 shrink-0" />
              <span>Arahkan kursor atau tap sel kotak matriks untuk melihat rincian jam sibuk.</span>
            </div>
          )}
        </div>

        {/* 2D Heatmap Square Matrix Grid */}
        <div className="w-full overflow-x-auto pb-2 scrollbar-thin">
          <div className="min-w-[620px] sm:min-w-0 space-y-1.5">
            <div className="grid grid-cols-[64px_repeat(14,minmax(0,1fr))] sm:grid-cols-[76px_repeat(14,minmax(0,1fr))] gap-1 sm:gap-1.5 items-center text-center">
              <div className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 text-left pl-1">Hari \ Jam</div>
              {OPERATING_HOURS.map((h) => (
                <div key={h} className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  {h.split(":")[0]}
                </div>
              ))}
            </div>

            {DAYS_OF_WEEK.map((dayObj) => {
              const dayCells = HEATMAP_2D_MATRIX.filter((c) => c.day === dayObj.full);
              return (
                <div key={dayObj.full} className="grid grid-cols-[64px_repeat(14,minmax(0,1fr))] sm:grid-cols-[76px_repeat(14,minmax(0,1fr))] gap-1 sm:gap-1.5 items-center">
                  <div className="text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 truncate pr-1">
                    <span className="sm:hidden">{dayObj.short}</span>
                    <span className="hidden sm:inline">{dayObj.full}</span>
                  </div>

                  {dayCells.map((cell) => {
                    const isSelected = activeCell?.day === cell.day && activeCell?.hour === cell.hour;
                    return (
                      <div
                        key={cell.hour}
                        onMouseEnter={() => setActiveCell(cell)}
                        onMouseLeave={() => setActiveCell(null)}
                        onClick={() => setActiveCell(cell)}
                        className={cn(
                          "aspect-square min-w-[32px] h-8 sm:h-9 rounded-lg border border-border/40 transition-all cursor-pointer flex items-center justify-center text-[10px] sm:text-xs font-medium relative select-none",
                          getIntensityClass(cell.load),
                          isSelected ? "ring-2 ring-cyan-400 ring-offset-1 ring-offset-background scale-105 z-20" : "hover:scale-105 hover:z-10"
                        )}
                      >
                        <span className="tabular-nums">{cell.load}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Color Spectrum Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Indikator Intensitas:</span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded border border-border/40 bg-muted/30 inline-block" />
              <span>Sangat Sepi (0–15%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded border border-primary/30 bg-primary/20 dark:bg-cyan-500/20 inline-block" />
              <span>Rendah (16–40%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded border border-primary/50 bg-primary/50 dark:bg-cyan-500/50 inline-block" />
              <span>Sedang (41–75%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded shadow-sm bg-primary dark:bg-cyan-500 inline-block" />
              <span>Peak Hour (76–100%)</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}