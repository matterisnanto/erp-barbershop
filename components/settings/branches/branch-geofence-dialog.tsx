"use client";

import React from "react";
import { Navigation, ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose, DialogDescription } from "@/components/ui/dialog";
import type { Branch } from "@/lib/mock-data";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedBranch: Branch | null;
  form: Omit<Branch, "id">;
  setField: (key: string, val: unknown) => void;
  onSave: () => void;
  onGetGPS: () => void;
}

export function BranchGeofenceDialog({
  open, onOpenChange, selectedBranch, form, setField, onSave, onGetGPS,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-md rounded-2xl p-4 sm:p-6 glass-card border border-white/20 dark:border-white/10">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-emerald-500">
            <Navigation className="h-5 w-5" /> Atur Geofencing Absensi
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Titik GPS & radius toleransi kehadiran di <strong>{selectedBranch?.name}</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2 text-xs">
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl space-y-1">
            <div className="font-semibold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" /> Radius Toleransi Valid
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Absensi selfie valid jika barber berada maksimal <strong>{form.radiusMeters} meter</strong> dari titik GPS ini.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Latitude</Label>
              <Input type="number" step="any" value={form.latitude} onChange={(e) => setField("latitude", parseFloat(e.target.value) || 0)} className="bg-white/5 border-white/20 rounded-xl h-9 font-mono" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Longitude</Label>
              <Input type="number" step="any" value={form.longitude} onChange={(e) => setField("longitude", parseFloat(e.target.value) || 0)} className="bg-white/5 border-white/20 rounded-xl h-9 font-mono" />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Radius Toleransi Absensi (Meter)</Label>
            <Input type="number" value={form.radiusMeters} onChange={(e) => setField("radiusMeters", parseInt(e.target.value) || 50)} className="bg-white/5 border-white/20 rounded-xl h-9 font-bold text-center text-sm" />
          </div>

          <Button type="button" variant="outline" onClick={onGetGPS} className="w-full glass-button text-xs h-9 justify-center">
            <RefreshCw className="mr-1.5 h-3.5 w-3.5 text-cyan-400" /> Ambil Koordinat GPS HP Saat Ini
          </Button>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-white/10">
          <DialogClose asChild><Button variant="ghost" className="text-xs">Batal</Button></DialogClose>
          <Button onClick={onSave} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-xs">
            <ShieldCheck className="mr-1.5 h-4 w-4" /> PIN & Update
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}