"use client";

import React from "react";
import { Users, Shield, UserCheck, KeyRound } from "lucide-react";
import { Card } from "@/components/ui/card";

interface UserKpiSummaryProps {
  totalUsers: number;
  activeUsers: number;
  totalRoles: number;
  activePins: number;
}

export function UserKpiSummary({
  totalUsers,
  activeUsers,
  totalRoles,
  activePins,
}: UserKpiSummaryProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
      <Card className="glass-card p-3 sm:p-4 space-y-1 border border-white/20 dark:border-white/10">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
          <span className="text-[11px] sm:text-xs font-medium">Total Pengguna Aktif</span>
          <Users className="h-4 w-4 text-cyan-500 shrink-0" />
        </div>
        <div className="text-base sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
          {activeUsers} <span className="text-xs font-normal text-slate-500">/ {totalUsers}</span>
        </div>
        <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">Pengguna terdaftar</p>
      </Card>

      <Card className="glass-card p-3 sm:p-4 space-y-1 border border-white/20 dark:border-white/10">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
          <span className="text-[11px] sm:text-xs font-medium">Total Role/Jabatan</span>
          <Shield className="h-4 w-4 text-violet-500 shrink-0" />
        </div>
        <div className="text-base sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
          {totalRoles}
        </div>
        <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">Role aktif</p>
      </Card>

      <Card className="glass-card p-3 sm:p-4 space-y-1 border border-white/20 dark:border-white/10">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
          <span className="text-[11px] sm:text-xs font-medium">Staf On-Duty Hari Ini</span>
          <UserCheck className="h-4 w-4 text-emerald-500 shrink-0" />
        </div>
        <div className="text-base sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
          {activeUsers}
        </div>
        <p className="text-[10px] sm:text-xs text-emerald-600 dark:text-emerald-400 font-medium">Aktif bertugas</p>
      </Card>

      <Card className="glass-card p-3 sm:p-4 space-y-1 border border-white/20 dark:border-white/10">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
          <span className="text-[11px] sm:text-xs font-medium">Supervisor PIN Active</span>
          <KeyRound className="h-4 w-4 text-amber-500 shrink-0" />
        </div>
        <div className="text-base sm:text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
          {activePins}
        </div>
        <p className="text-[10px] sm:text-xs text-amber-600 dark:text-amber-400 font-medium">PIN aktif</p>
      </Card>
    </div>
  );
}