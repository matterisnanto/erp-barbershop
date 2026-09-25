"use client";

import {
  CloudOff,
  Database,
  Loader2,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DataSource } from "@/lib/types/workspace";

interface HrmSyncBarProps {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastMessage: string;
  mode: DataSource;
  onSyncNow: () => void;
}

/**
 * Connectivity + queue depth for the HRM queues.
 *
 * Absensi and haircut notes are captured on a phone, often out of signal, so
 * the screen always states where the data currently lives instead of implying
 * it reached the database.
 */
export function HrmSyncBar({
  isOnline,
  pendingCount,
  isSyncing,
  lastMessage,
  mode,
  onSyncNow,
}: HrmSyncBarProps) {
  return (
    <div className="glass-card flex flex-wrap items-center gap-3 p-4">
      <span
        className={
          isOnline
            ? "grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-400/15"
            : "grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-400/30 bg-amber-400/15"
        }
      >
        {isOnline ? (
          <Wifi className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
        ) : (
          <WifiOff className="h-5 w-5 text-amber-600 dark:text-amber-300" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {isOnline ? "Terhubung" : "Mode Offline"}
          </p>
          <Badge variant={mode === "supabase" ? "success" : "warning"}>
            <Database className="h-3 w-3" />
            {mode === "supabase" ? "Supabase" : "Mode demo"}
          </Badge>
          {pendingCount > 0 ? (
            <Badge variant="cyan">
              <CloudOff className="h-3 w-3" />
              {pendingCount} menunggu unggah
            </Badge>
          ) : (
            <Badge variant="glass">Antrean bersih</Badge>
          )}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {pendingCount > 0 && !isOnline
            ? "Absensi dan catatan tetap tersimpan di perangkat, lalu diunggah otomatis saat internet kembali."
            : lastMessage}
        </p>
      </div>

      <Button
        type="button"
        variant="glass"
        size="sm"
        onClick={onSyncNow}
        disabled={isSyncing}
        className="text-slate-900 dark:text-white"
      >
        {isSyncing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <RefreshCw className="h-4 w-4" />
        )}
        Sinkronkan
      </Button>
    </div>
  );
}
