"use client";

import React from "react";
import {
  MapPin, Wrench, CheckCircle2, XCircle, User, Phone,
  Scissors, Clock, Navigation, Pencil
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Branch } from "@/lib/mock-data";

interface Props {
  filtered: Branch[];
  onOpenMap: (b: Branch) => void;
  onOpenEdit: (b: Branch) => void;
  onToggleStatus: (b: Branch) => void;
  onOpenGeofence: (b: Branch) => void;
}

export function BranchMobileList({
  filtered, onOpenMap, onOpenEdit, onToggleStatus, onOpenGeofence,
}: Props) {
  if (filtered.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/20 p-8 text-center text-slate-500 text-xs sm:hidden">
        Tidak ada data cabang yang cocok.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 sm:hidden">
      {filtered.map((b) => (
        <div
          key={b.id}
          className="glass-card rounded-2xl border border-white/20 dark:border-white/10 bg-white/10 dark:bg-black/30 p-3.5 shadow-xl backdrop-blur-md space-y-3"
        >
          <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">{b.name}</h3>
                <Badge variant="cyan" className="text-[10px] px-1.5 py-0 font-mono">
                  {b.code || "CBG-01"}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                <MapPin className="h-3 w-3 text-cyan-500 shrink-0" />
                <span>{b.city}</span>
              </p>
            </div>
            <div>
              {b.isMaintenance ? (
                <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] px-2 py-0.5 font-medium shrink-0">
                  <Wrench className="mr-1 h-3 w-3 inline" /> Maint.
                </Badge>
              ) : b.isOpen ? (
                <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] px-2 py-0.5 font-medium shrink-0">
                  <CheckCircle2 className="mr-1 h-3 w-3 inline" /> Buka
                </Badge>
              ) : (
                <Badge className="bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/30 text-[10px] px-2 py-0.5 font-medium shrink-0">
                  <XCircle className="mr-1 h-3 w-3 inline" /> Tutup
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{b.address}</p>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                <User className="h-3.5 w-3.5 text-cyan-500 shrink-0" />
                <span className="truncate">{b.managerName || "Manager N/A"}</span>
              </div>
              <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300 justify-end">
                <Phone className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>{b.phone || "-"}</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <Scissors className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <strong>{b.stationsCount || 5} Station / Kursi</strong>
              </span>
              <span className="text-amber-500 font-semibold">⭐ {b.rating}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 bg-white/5 dark:bg-black/20 p-2 rounded-xl border border-white/10">
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3 text-cyan-400 shrink-0" />
              <span>{b.openHours}</span>
            </div>
            <div className="flex items-center gap-1">
              <Navigation className="h-3 w-3 text-emerald-400 shrink-0" />
              <span>Radius: <strong>{b.radiusMeters}m</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/10">
            <Button size="sm" variant="outline" onClick={() => onOpenMap(b)} className="h-8 text-[11px] glass-button justify-center">
              <MapPin className="mr-1 h-3.5 w-3.5 text-cyan-500" /> Detail / Peta
            </Button>
            <Button size="sm" variant="outline" onClick={() => onOpenEdit(b)} className="h-8 text-[11px] glass-button justify-center">
              <Pencil className="mr-1 h-3.5 w-3.5 text-cyan-400" /> Edit Profil
            </Button>
            <Button size="sm" variant="outline" onClick={() => onToggleStatus(b)} className="h-8 text-[11px] glass-button justify-center">
              <Clock className="mr-1 h-3.5 w-3.5 text-amber-400" /> {b.isOpen ? "Set Tutup" : "Set Buka"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => onOpenGeofence(b)} className="h-8 text-[11px] glass-button justify-center">
              <Navigation className="mr-1 h-3.5 w-3.5 text-emerald-400" /> Set Geofence
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}