"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Plus, Pencil, Trash2, Users, Shield, Building2, Phone,
  Search, UserCog, AlertTriangle, Lock, Eye, EyeOff,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/auth/rbac";
import { USER_ROLES, ROLE_LABELS } from "@/lib/auth/rbac";
import { branches } from "@/lib/mock-data";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface SysUser {
  id: string; name: string; phone: string; role: UserRole; branchId: string; status: "active" | "inactive"; pin: string;
}

const INITIAL_USERS: SysUser[] = [
  { id:"u-001", name:"Andi Wijaya", phone:"+62 812-3456-0001", role:"SUPER_ADMIN", branchId:"br-sudirman", status:"active", pin:"123456" },
  { id:"u-002", name:"Rina Marlina", phone:"+62 812-3456-0002", role:"BRANCH_MANAGER", branchId:"br-kemang", status:"active", pin:"654321" },
  { id:"u-003", name:"Budi Santoso", phone:"+62 812-3456-0003", role:"BRANCH_MANAGER", branchId:"br-dago", status:"active", pin:"112233" },
  { id:"u-004", name:"Ketut Darma", phone:"+62 812-3456-0004", role:"AREA_MANAGER", branchId:"br-seminyak", status:"active", pin:"334455" },
  { id:"u-005", name:"Sari Dewi", phone:"+62 812-3456-0005", role:"CASHIER", branchId:"br-sudirman", status:"active", pin:"111222" },
  { id:"u-006", name:"Rizky Pratama", phone:"+62 812-3456-0006", role:"BARBER", branchId:"br-sudirman", status:"active", pin:"222333" },
  { id:"u-007", name:"Fajar Nugroho", phone:"+62 812-3456-0007", role:"BARBER", branchId:"br-sudirman", status:"active", pin:"444555" },
  { id:"u-008", name:"Dimas Saputra", phone:"+62 812-3456-0008", role:"BARBER", branchId:"br-kemang", status:"active", pin:"555666" },
  { id:"u-009", name:"Agus Setiawan", phone:"+62 812-3456-0009", role:"CASHIER", branchId:"br-dago", status:"inactive", pin:"777888" },
];

const roleColor: Record<UserRole, string> = {
  SUPER_ADMIN: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  AREA_MANAGER: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  BRANCH_MANAGER: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
  CASHIER: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  BARBER: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
};

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

function branchName(id: string) { return branches.find(b => b.id === id)?.name ?? "Semua Cabang"; }

const EMPTY_FORM: Omit<SysUser, "id"> = { name: "", phone: "", role: "CASHIER", branchId: "br-sudirman", status: "active", pin: "123456" };

export function UsersPageClient() {
  const [list, setList] = useState<SysUser[]>(INITIAL_USERS);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<SysUser, "id">>(EMPTY_FORM);
  const [delTarget, setDelTarget] = useState<SysUser | null>(null);
  const [showPin, setShowPin] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const filtered = list.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.phone.includes(search) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  const active = list.filter(u => u.status === "active").length;

  const openAdd = () => { setEditId(null); setForm(EMPTY_FORM); setShowPin(false); setDialogOpen(true); };
  const openEdit = (u: SysUser) => {
    setEditId(u.id);
    setForm({ name: u.name, phone: u.phone, role: u.role, branchId: u.branchId, status: u.status, pin: u.pin });
    setShowPin(false);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) { showToast("Nama wajib diisi", "error"); return; }
    if (form.pin.length !== 6) { showToast("PIN harus 6 digit", "error"); return; }
    if (editId) {
      setList(prev => prev.map(u => u.id === editId ? { ...u, ...form } : u));
      showToast(`Pengguna "${form.name}" berhasil diperbarui`);
    } else {
      const id = "u-" + Date.now().toString(36);
      setList(prev => [...prev, { id, ...form }]);
      showToast(`Pengguna "${form.name}" berhasil ditambahkan`);
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (!delTarget) return;
    const name = delTarget.name;
    setList(prev => prev.filter(u => u.id !== delTarget.id));
    setDelTarget(null);
    showToast(`Pengguna "${name}" berhasil dihapus`);
  };

  const set = (key: string, val: string) => setForm(f => ({ ...f, [key]: val }));

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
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
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            <UserCog className="h-5 w-5 text-cyan-500" /> Pengguna &amp; Role
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">Kelola pengguna sistem, penugasan role RBAC, dan kontrol akses per cabang.</p>
        </div>
        <Button variant="primary" onClick={openAdd}><Plus className="h-4 w-4" /> Tambah Pengguna</Button>
      </motion.div>

      {/* Search */}
      <motion.div variants={up} className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input placeholder="Cari nama, telepon, atau role..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </motion.div>

      {/* Stats */}
      <motion.div variants={up} className="grid gap-3 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 dark:bg-white/5"><Users className="h-5 w-5 text-slate-400" /></div>
          <div><p className="text-xs text-slate-500">Total Pengguna</p><p className="text-2xl font-bold text-slate-900 dark:text-white">{list.length}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15"><Shield className="h-5 w-5 text-emerald-500" /></div>
          <div><p className="text-xs text-slate-500">Aktif</p><p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{active}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/15"><Building2 className="h-5 w-5 text-cyan-500" /></div>
          <div><p className="text-xs text-slate-500">Role Types</p><p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{new Set(list.map(u => u.role)).size}</p></div>
        </CardContent></Card>
      </motion.div>

      {/* Table */}
      <motion.div variants={up}>
        <Card className="glass-card">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="p-4">Nama</th><th className="p-4 hidden md:table-cell">Telepon</th><th className="p-4">Cabang</th>
                  <th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4 text-right">Aksi</th>
                </tr></thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr><td colSpan={6} className="p-8 text-center text-slate-500">Tidak ada data ditemukan.</td></tr>
                  )}
                  {filtered.map(u => (
                    <tr key={u.id} className="border-b border-white/5 transition-colors hover:bg-white/5">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[11px] font-bold text-white", roleColor[u.role])}>
                            <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/15 text-xs font-bold text-slate-900 dark:text-white">{getInitials(u.name)}</span>
                          </div>
                          <div><p className="font-semibold text-slate-900 dark:text-white whitespace-nowrap">{u.name}</p><p className="flex items-center gap-1 text-[11px] text-slate-500"><Lock className="h-2.5 w-2.5" />PIN: ***{u.pin.slice(-3)}</p></div>
                        </div>
                      </td>
                      <td className="p-4 hidden md:table-cell whitespace-nowrap text-slate-700 dark:text-slate-300"><Phone className="mr-1 inline h-3 w-3" />{u.phone}</td>
                      <td className="p-4 text-xs text-slate-600 dark:text-slate-400">{branchName(u.branchId)}</td>
                      <td className="p-4"><Badge variant="glass" className={cn("text-[10px]", roleColor[u.role])}>{ROLE_LABELS[u.role]}</Badge></td>
                      <td className="p-4"><Badge variant={u.status === "active" ? "success" : "glass"} className="text-[10px]">{u.status === "active" ? "Aktif" : "Nonaktif"}</Badge></td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(u)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600" onClick={() => setDelTarget(u)}><Trash2 className="h-3.5 w-3.5" /></Button>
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
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editId ? "Edit Pengguna" : "Tambah Pengguna Baru"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="u-name">Nama Lengkap *</Label>
              <Input id="u-name" value={form.name} onChange={e => set("name", e.target.value)} placeholder="Nama lengkap" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-phone">No. HP</Label>
              <Input id="u-phone" value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+62 812-..." />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="u-role">Role / Peran</Label>
                <Select id="u-role" value={form.role} onChange={e => set("role", e.target.value)}>
                  {USER_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-branch">Cabang Penugasan</Label>
                <Select id="u-branch" value={form.branchId} onChange={e => set("branchId", e.target.value)}>
                  <option value="all">Semua Cabang</option>
                  {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-pin">PIN 6 Digit</Label>
              <div className="relative">
                <Input id="u-pin" type={showPin ? "text" : "password"} maxLength={6} pattern="[0-9]{6}" inputMode="numeric"
                  value={form.pin} onChange={e => set("pin", e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456" className="pr-10" />
                <button type="button" onClick={() => setShowPin(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-[10px] text-slate-500">PIN digunakan untuk autentikasi POS kasir.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-status">Status</Label>
              <Select id="u-status" value={form.status} onChange={e => set("status", e.target.value as "active" | "inactive")}>
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <Button variant="primary" onClick={handleSave}>{editId ? "Simpan Perubahan" : "Tambah Pengguna"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!delTarget} onOpenChange={o => { if (!o) setDelTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400"><AlertTriangle className="h-5 w-5" /> Nonaktifkan Pengguna?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Anda yakin ingin menghapus pengguna <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</span>?
            Pengguna tidak akan bisa login setelah dihapus.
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
