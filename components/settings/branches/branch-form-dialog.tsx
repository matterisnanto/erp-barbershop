"use client";

import React from "react";
import { Store, Navigation, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose, DialogDescription } from "@/components/ui/dialog";
import type { Branch } from "@/lib/mock-data";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editId: string | null;
  form: Omit<Branch, "id">;
  setField: (key: string, val: unknown) => void;
  onSave: () => void;
  onGetGPS: () => void;
}

export function BranchFormDialog({ open, onOpenChange, editId, form, setField, onSave, onGetGPS }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-xl rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto glass-card border border-white/20 dark:border-white/10">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Store className="h-5 w-5 text-cyan-500" />
            {editId ? "Edit Profil Cabang" : "Tambah Cabang Baru"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Detail profil, GPS, manager & station.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2 text-xs">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Kode Cabang</Label>
            <Input value={form.code || ""} onChange={(e) => setField("code", e.target.value)} placeholder="CBG-BDG01" className="bg-white/5 border-white/20 rounded-xl h-9" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Nama Cabang *</Label>
            <Input value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder="BarberX - Dago Heritage" className="bg-white/5 border-white/20 rounded-xl h-9" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Kota</Label>
            <Input value={form.city} onChange={(e) => setField("city", e.target.value)} placeholder="Bandung" className="bg-white/5 border-white/20 rounded-xl h-9" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Store Manager</Label>
            <Input value={form.managerName || ""} onChange={(e) => setField("managerName", e.target.value)} placeholder="Bayu Anggara" className="bg-white/5 border-white/20 rounded-xl h-9" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">No. Telepon / WA</Label>
            <Input value={form.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="+62 22 2504 7712" className="bg-white/5 border-white/20 rounded-xl h-9" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Station / Kursi</Label>
            <Input type="number" value={form.stationsCount || 5} onChange={(e) => setField("stationsCount", parseInt(e.target.value) || 1)} className="bg-white/5 border-white/20 rounded-xl h-9" />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs font-semibold">Alamat Lengkap Cabang *</Label>
            <Input value={form.address} onChange={(e) => setField("address", e.target.value)} placeholder="Jl. Ir. H. Juanda No. 128, Dago, Bandung" className="bg-white/5 border-white/20 rounded-xl h-9" />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs font-semibold">Jam Operasional</Label>
            <Input value={form.openHours} onChange={(e) => setField("openHours", e.target.value)} placeholder="09.00 – 21.00 WIB" className="bg-white/5 border-white/20 rounded-xl h-9" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Latitude GPS</Label>
            <Input type="number" step="any" value={form.latitude} onChange={(e) => setField("latitude", parseFloat(e.target.value) || 0)} className="bg-white/5 border-white/20 rounded-xl h-9 font-mono" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Longitude GPS</Label>
            <Input type="number" step="any" value={form.longitude} onChange={(e) => setField("longitude", parseFloat(e.target.value) || 0)} className="bg-white/5 border-white/20 rounded-xl h-9 font-mono" />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs font-semibold">Radius Geofence (Meter)</Label>
            <div className="flex items-center gap-2">
              <Input type="number" value={form.radiusMeters} onChange={(e) => setField("radiusMeters", parseInt(e.target.value) || 50)} className="bg-white/5 border-white/20 rounded-xl h-9 font-bold" />
              <Button type="button" variant="outline" onClick={onGetGPS} className="glass-button text-xs h-9 shrink-0">
                <Navigation className="mr-1 h-3.5 w-3.5 text-cyan-400" /> GPS HP
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t border-white/10">
          <DialogClose asChild><Button variant="ghost" className="text-xs">Batal</Button></DialogClose>
          <Button onClick={onSave} className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-semibold text-xs">
            <ShieldCheck className="mr-1.5 h-4 w-4" /> PIN & Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}