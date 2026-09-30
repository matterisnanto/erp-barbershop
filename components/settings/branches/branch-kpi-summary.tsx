"use client";

import React from "react";
import { Store, Users, Scissors, Wifi } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { Branch } from "@/lib/mock-data";

interface BranchKpiSummaryProps {
  list: Branch[];
}

export function BranchKpiSummary({ list }: BranchKpiSummaryProps) {
  const activeCount = list.filter((b) => b.isOpen && !b.isMaintenance).length;
  const totalBarbersOnDuty = 18;
  const totalStations = list.reduce((acc, b) => acc + (b.stationsCount || 5), 0);
  const onlineSyncCount = list.length;

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
      <Card className="glass-card p-3 sm:p-4 space-y-1 border border-white/20 dark:border-white/10">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
          <span className="text-[11px] sm:text-xs font-medium">Total Cabang Aktif</span>
          <Store className="h-4 w-4 text-cyan-500 shrink-0" />
        </div>
        <div className="text-base sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
          {activeCount} <span className="text-xs font-normal text-slate-500">/ {list.length} Buka</span>
        </div>
        <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">Status operasional</p>
      </Card>

      <Card className="glass-card p-3 sm:p-4 space-y-1 border border-white/20 dark:border-white/10">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
          <span className="text-[11px] sm:text-xs font-medium">Barber On-Duty</span>
          <Users className="h-4 w-4 text-emerald-500 shrink-0" />
        </div>
        <div className="text-base sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
          {totalBarbersOnDuty} <span className="text-xs font-normal text-slate-500">Barber</span>
        </div>
        <p className="text-[10px] sm:text-xs text-emerald-600 dark:text-emerald-400 font-medium">Aktif melayani</p>
      </Card>

      <Card className="glass-card p-3 sm:p-4 space-y-1 border border-white/20 dark:border-white/10">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
          <span className="text-[11px] sm:text-xs font-medium">Station / Kursi</span>
          <Scissors className="h-4 w-4 text-amber-500 shrink-0" />
        </div>
        <div className="text-base sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
          {totalStations} <span className="text-xs font-normal text-slate-500">Kursi</span>
        </div>
        <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">Kapasitas potong</p>
      </Card>

      <Card className="glass-card p-3 sm:p-4 space-y-1 border border-white/20 dark:border-white/10">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
          <span className="text-[11px] sm:text-xs font-medium">Sync Realtime</span>
          <Wifi className="h-4 w-4 text-cyan-400 shrink-0" />
        </div>
        <div className="text-base sm:text-2xl font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
          {onlineSyncCount} / {list.length} <span className="text-xs font-normal text-slate-500">Online</span>
        </div>
        <p className="text-[10px] sm:text-xs text-cyan-600 dark:text-cyan-400 font-medium">Database terhubung</p>
      </Card>
    </div>
  );
}