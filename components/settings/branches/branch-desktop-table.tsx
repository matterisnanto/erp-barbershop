"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Navigation, Pencil, Trash2 } from "lucide-react";
import type { Branch } from "@/lib/mock-data";

interface Props {
  filtered: Branch[];
  onOpenGeofence: (b: Branch) => void;
  onOpenEdit: (b: Branch) => void;
  onDelete: (b: Branch) => void;
}

export function BranchDesktopTable({
  filtered, onOpenGeofence, onOpenEdit, onDelete,
}: Props) {
  return (
    <div className="hidden sm:block">
      <div className="w-full overflow-x-auto rounded-2xl border border-white/20 dark:border-white/10 bg-white/10 dark:bg-black/30 backdrop-blur-md shadow-xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/15 bg-white/5 dark:bg-black/20 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <tr>
              <th className="py-3.5 px-4">Kode & Cabang</th>
              <th className="py-3.5 px-4">Store Manager & Telp</th>
              <th className="py-3.5 px-4 text-center">Station / Kursi</th>
              <th className="py-3.5 px-4">Jam Operasional</th>
              <th className="py-3.5 px-4">Geofence GPS</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 text-slate-800 dark:text-slate-200">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500">
                  Tidak ada data cabang yang cocok dengan pencarian.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <Badge variant="cyan" className="font-mono text-[10px]">
                        {b.code || "CBG-BDG01"}
                      </Badge>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{b.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{b.address}, {b.city}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <div className="font-medium text-slate-900 dark:text-white">{b.managerName || "Store Manager"}</div>
                    <div className="text-slate-500 dark:text-slate-400">{b.phone}</div>
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold tabular-nums">
                    {b.stationsCount || 5} Station
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                    {b.openHours}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <div className="flex items-center gap-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      <Navigation className="h-3 w-3 shrink-0" />
                      {b.latitude.toFixed(4)}, {b.longitude.toFixed(4)}
                    </div>
                    <div className="text-[10px] text-slate-500">Radius: {b.radiusMeters} Meter</div>
                  </td>
                  <td className="py-3.5 px-4">
                    {b.isMaintenance ? (
                      <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs">
                        Maintenance
                      </Badge>
                    ) : b.isOpen ? (
                      <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-xs">
                        Buka / Aktif
                      </Badge>
                    ) : (
                      <Badge className="bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/30 text-xs">
                        Tutup
                      </Badge>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onOpenGeofence(b)}
                      title="Atur Geofence Absensi"
                      className="h-8 w-8 p-0 text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10"
                    >
                      <Navigation className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onOpenEdit(b)}
                      title="Edit Profil Cabang"
                      className="h-8 w-8 p-0 text-cyan-500 hover:text-cyan-400 hover:bg-cyan-500/10"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onDelete(b)}
                      title="Hapus Cabang"
                      className="h-8 w-8 p-0 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}