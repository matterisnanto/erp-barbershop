"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Plus, Pencil, Trash2, Phone, Store, CircleDot, Search,
  Globe, Ruler, AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { branches as seedBranches, type Branch } from "@/lib/mock-data";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

const EMPTY_FORM: Omit<Branch, "id"> = {
  name: "", city: "", address: "", phone: "",
  latitude: 0, longitude: 0, radiusMeters: 50,
  openHours: "09.00 - 21.00 WIB", rating: 4.5, isOpen: true,
};

export function BranchesPageClient() {
  const [list, setList] = useState<Branch[]>(seedBranches);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Branch, "id">>(EMPTY_FORM);
  const [delTarget, setDelTarget] = useState<Branch | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const filtered = list.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.city.toLowerCase().includes(search.toLowerCase()) ||
    b.address.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => { setEditId(null); setForm(EMPTY_FORM); setDialogOpen(true); };
  const openEdit = (b: Branch) => {
    setEditId(b.id);
    setForm({ name: b.name, city: b.city, address: b.address, phone: b.phone,
      latitude: b.latitude, longitude: b.longitude, radiusMeters: b.radiusMeters,
      openHours: b.openHours, rating: b.rating, isOpen: b.isOpen });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.address.trim()) { showToast("Nama & alamat wajib diisi", "error"); return; }
    if (editId) {
      setList(prev => prev.map(b => b.id === editId ? { ...b, ...form } : b));
      showToast(`Cabang "${form.name}" berhasil diperbarui`);
    } else {
      const id = "br-" + Date.now().toString(36);
      setList(prev => [...prev, { id, ...form }]);
      showToast(`Cabang "${form.name}" berhasil ditambahkan`);
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (!delTarget) return;
    const name = delTarget.name;
    setList(prev => prev.filter(b => b.id !== delTarget.id));
    setDelTarget(null);
    showToast(`Cabang "${name}" berhasil dihapus`);
  };

  const set = (key: string, val: string | number | boolean) => setForm(f => ({ ...f, [key]: val }));

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      {/* Toast */}
      {toast && (
        <div className={cn("fixed bottom-6 right-6 z-[9999] rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-xl",
          toast.type === "success" ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
          : "border-red-400/30 bg-red-500/15 text-red-700 dark:text-red-300",
        )}>{toast.msg}</div>
      )}

      {/* Header */}
      <motion.div variants={up} className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <Store className="h-5 w-5 text-cyan-500" /> Cabang &amp; Outlet
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Kelola data cabang, GPS geofencing, dan status aktif.</p>
        </div>
        <Button variant="primary" onClick={openAdd}><Plus className="h-4 w-4" /> Tambah Cabang</Button>
      </motion.div>

      {/* Search */}
      <motion.div variants={up} className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input placeholder="Cari cabang..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </motion.div>

      {/* Stats */}
      <motion.div variants={up} className="grid gap-3 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 dark:bg-white/5"><Store className="h-5 w-5 text-slate-400" /></div>
          <div><p className="text-xs text-slate-500">Total Cabang</p><p className="text-2xl font-bold text-slate-900 dark:text-white">{list.length}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15"><CircleDot className="h-5 w-5 text-emerald-500" /></div>
          <div><p className="text-xs text-slate-500">Aktif</p><p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{list.filter(b => b.isOpen).length}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-500/15"><Globe className="h-5 w-5 text-amber-500" /></div>
          <div><p className="text-xs text-slate-500">Kota</p><p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{new Set(list.map(b => b.city)).size}</p></div>
        </CardContent></Card>
      </motion.div>

      {/* Table */}
      <motion.div variants={up}>
        <Card className="glass-card">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="p-4">Nama Cabang</th><th className="p-4">Alamat</th><th className="p-4 hidden lg:table-cell">Telepon</th>
                  <th className="p-4 hidden xl:table-cell">Lat</th><th className="p-4 hidden xl:table-cell">Lng</th>
                  <th className="p-4 hidden lg:table-cell">Radius</th><th className="p-4">Status</th><th className="p-4 text-right">Aksi</th>
                </tr></thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr><td colSpan={8} className="p-8 text-center text-slate-500">Tidak ada data ditemukan.</td></tr>
                  )}
                  {filtered.map(b => (
                    <tr key={b.id} className="border-b border-white/5 transition-colors hover:bg-white/5">
                      <td className="p-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{b.name}</td>
                      <td className="p-4 text-xs text-slate-600 dark:text-slate-400 max-w-[250px] truncate">{b.address}</td>
                      <td className="p-4 hidden lg:table-cell text-slate-700 dark:text-slate-300 whitespace-nowrap"><Phone className="mr-1 inline h-3 w-3" />{b.phone}</td>
                      <td className="p-4 hidden xl:table-cell text-xs tabular-nums text-slate-600 dark:text-slate-400">{b.latitude}</td>
                      <td className="p-4 hidden xl:table-cell text-xs tabular-nums text-slate-600 dark:text-slate-400">{b.longitude}</td>
                      <td className="p-4 hidden lg:table-cell"><span className="flex items-center gap-1 text-xs"><Ruler className="h-3 w-3 text-slate-400" /><span className="tabular-nums font-medium text-cyan-600 dark:text-cyan-400">{b.radiusMeters}m</span></span></td>
                      <td className="p-4"><Badge variant={b.isOpen ? "success" : "glass"} className="text-[10px]"><CircleDot className="mr-1 h-2.5 w-2.5" />{b.isOpen ? "Aktif" : "Nonaktif"}</Badge></td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(b)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600" onClick={() => setDelTarget(b)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editId ? "Edit Cabang" : "Tambah Cabang Baru"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="br-name">Nama Cabang *</Label>
              <Input id="br-name" value={form.name} onChange={e => set("name", e.target.value)} placeholder="BarberX Flagship ..." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="br-city">Kota</Label>
              <Input id="br-city" value={form.city} onChange={e => set("city", e.target.value)} placeholder="Jakarta Selatan" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="br-phone">Telepon</Label>
              <Input id="br-phone" value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+62 21 ..." />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="br-address">Alamat Lengkap *</Label>
              <Input id="br-address" value={form.address} onChange={e => set("address", e.target.value)} placeholder="Jl. ..." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="br-lat">Latitude</Label>
              <Input id="br-lat" type="number" step="any" value={form.latitude} onChange={e => set("latitude", parseFloat(e.target.value) || 0)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="br-lng">Longitude</Label>
              <Input id="br-lng" type="number" step="any" value={form.longitude} onChange={e => set("longitude", parseFloat(e.target.value) || 0)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="br-radius">Radius Geofence (m)</Label>
              <Input id="br-radius" type="number" value={form.radiusMeters} onChange={e => set("radiusMeters", parseInt(e.target.value) || 50)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="br-hours">Jam Operasional</Label>
              <Input id="br-hours" value={form.openHours} onChange={e => set("openHours", e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <Button variant="primary" onClick={handleSave}>{editId ? "Simpan Perubahan" : "Tambah Cabang"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!delTarget} onOpenChange={o => { if (!o) setDelTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400"><AlertTriangle className="h-5 w-5" /> Hapus Cabang?</DialogTitle>
          </DialogHeader>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Anda yakin ingin menghapus cabang <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</span>?
            Tindakan ini tidak dapat dibatalkan.
          </p>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <DialogClose asChild><Button variant="destructive" onClick={handleDelete}>Hapus</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
