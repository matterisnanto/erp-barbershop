"use client";

import React from "react";
import { MapPin, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Branch } from "@/lib/mock-data";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedBranch: Branch | null;
}

export function BranchMapDialog({ open, onOpenChange, selectedBranch }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-lg rounded-2xl p-4 sm:p-6 glass-card border border-white/20 dark:border-white/10">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-cyan-500" />
            Lokasi Cabang: {selectedBranch?.name}
          </DialogTitle>
        </DialogHeader>

        {selectedBranch && (
          <div className="space-y-3 text-xs">
            <div className="relative h-44 w-full rounded-2xl overflow-hidden border border-white/20 bg-slate-900 flex flex-col items-center justify-center p-4 text-center">
              <div className="absolute inset-0 bg-gradient-to-tr from-cyan-950/60 to-slate-900/90" />
              <MapPin className="h-10 w-10 text-cyan-400 animate-bounce relative z-10" />
              <div className="relative z-10 mt-2">
                <p className="font-bold text-white text-sm">{selectedBranch.name}</p>
                <p className="text-[11px] text-slate-300 font-mono mt-0.5">
                  {selectedBranch.latitude}, {selectedBranch.longitude}
                </p>
              </div>
            </div>

            <div className="bg-white/5 dark:bg-black/20 p-3 rounded-xl border border-white/10 space-y-1.5">
              <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-cyan-400" /> Alamat Lengkap
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">{selectedBranch.address}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-white/10">
                <span>Manager: <strong>{selectedBranch.managerName || "N/A"}</strong></span>
                <span>Jam: <strong>{selectedBranch.openHours}</strong></span>
              </div>
            </div>

            <a
              href={`https://maps.google.com/?q=${selectedBranch.latitude},${selectedBranch.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-semibold border border-cyan-500/30 hover:bg-cyan-500/30 transition-all text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Buka di Google Maps
            </a>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}