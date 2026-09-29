"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Users, UserPlus, Pencil, Trash2, Search, ShieldCheck, Phone, MapPin,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface Employee {
  id: string;
  nik: string; nama: string; foto: string; cabang: string;
  jabatan: string; hp: string; status: "AKTIF" | "NONAKTIF" | "CUTI";
  gaji: number; komisi: number;
}

const INITIAL_EMPLOYEES: Employee[] = [
  { id:"e-001", nik:"BRB-001", nama:"Andi Saputra", foto:"AS", cabang:"Sudirman", jabatan:"Senior Barber", hp:"081234567890", status:"AKTIF", gaji:5000000, komisi:30 },
  { id:"e-002", nik:"BRB-002", nama:"Budi Santoso", foto:"BS", cabang:"Kemang", jabatan:"Barber", hp:"081234567891", status:"AKTIF", gaji:4000000, komisi:25 },
  { id:"e-003", nik:"BRB-003", nama:"Citra Dewi", foto:"CD", cabang:"Sudirman", jabatan:"Cashier", hp:"081234567892", status:"AKTIF", gaji:3500000, komisi:5 },
  { id:"e-004", nik:"BRB-004", nama:"Dimas Prayogo", foto:"DP", cabang:"Dago", jabatan:"Junior Barber", hp:"081234567893", status:"AKTIF", gaji:3000000, komisi:20 },
  { id:"e-005", nik:"BRB-005", nama:"Eka Putri", foto:"EP", cabang:"Seminyak", jabatan:"Senior Barber", hp:"081234567894", status:"NONAKTIF", gaji:5000000, komisi:30 },
  { id:"e-006", nik:"BRB-006", nama:"Fajar Nugroho", foto:"FN", cabang:"Kemang", jabatan:"Manager", hp:"081234567895", status:"AKTIF", gaji:7000000, komisi:10 },
];

const EMPTY_FORM: Omit<Employee, "id"> = {
  nik: "", nama: "", foto: "", cabang: "Sudirman",
  jabatan: "Barber", hp: "", status: "AKTIF", gaji: 0, komisi: 0,
};

function fmtRp(n: number) { return `Rp ${n.toLocaleString("id-ID")}`; }

const STATUS_COLORS: Record<string, string> = {
  AKTIF: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  NONAKTIF: "bg-red-500/15 text-red-600 dark:text-red-400",
  CUTI: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
};

export function EmployeesPageClient() {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();

  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Employee, "id">>(EMPTY_FORM);
  const [delTarget, setDelTarget] = useState<Employee | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState<"add" | "edit" | "delete">("add");
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const isSuperAdmin = user.role === "SUPER_ADMIN";

  const set = useCallback((field: string, value: unknown) => setForm((p) => ({ ...p, [field]: value })), []);

  function canAdd() { return isSuperAdmin || hasActionPermission(user.role, "hrm_add", actionPermissionMatrix); }
  function canEdit() { return isSuperAdmin || hasActionPermission(user.role, "hrm_edit", actionPermissionMatrix); }
  function canDelete() { return isSuperAdmin || hasActionPermission(user.role, "hrm_delete", actionPermissionMatrix); }

  function openAdd() {
    if (!canAdd()) { toast("Anda tidak memiliki izin menambah karyawan.", "error"); return; }
    setForm(EMPTY_FORM); setEditId(null); setPinAction("add");
    if (isSuperAdmin) { setDialogOpen(true); return; }
    setPendingAction(() => () => setDialogOpen(true));
    setPinModalOpen(true);
  }

  function openEdit(emp: Employee) {
    if (!canEdit()) { toast("Anda tidak memiliki izin mengedit karyawan.", "error"); return; }
    setForm({ ...emp }); setEditId(emp.id); setPinAction("edit");
    if (isSuperAdmin) { setDialogOpen(true); return; }
    setPendingAction(() => () => setDialogOpen(true));
    setPinModalOpen(true);
  }

  function openDelete(emp: Employee) {
    if (!canDelete()) { toast("Anda tidak memiliki izin menghapus karyawan.", "error"); return; }
    setPinAction("delete");
    if (isSuperAdmin) { setDelTarget(emp); return; }
    setPendingAction(() => () => setDelTarget(emp));
    setPinModalOpen(true);
  }

  function handleSave() {
    if (!form.nama.trim() || !form.nik.trim()) return;
    if (editId) {
      setEmployees((p) => p.map((e) => (e.id === editId ? { ...e, ...form } : e)));
      toast("Data karyawan berhasil diperbarui.", "success");
    } else {
      setEmployees((p) => [...p, { id: `e-${Date.now()}`, ...form }]);
      toast("Karyawan baru berhasil ditambahkan.", "success");
    }
    setDialogOpen(false);
  }

  function handleDelete() {
    if (delTarget) {
      setEmployees((p) => p.filter((e) => e.id !== delTarget.id));
      toast(`Karyawan "${delTarget.nama}" berhasil dihapus/dinonaktifkan.`, "success");
    }
    setDelTarget(null);
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return employees.filter((e) =>
      e.nama.toLowerCase().includes(q) || e.nik.toLowerCase().includes(q) || e.jabatan.toLowerCase().includes(q) || e.hp.includes(q)
    );
  }, [employees, search]);

  const totalActive = employees.filter((e) => e.status === "AKTIF").length;
  const avgGaji = employees.length > 0 ? Math.round(employees.reduce((s, e) => s + e.gaji, 0) / employees.length) : 0;

  const PIN_LABELS: Record<string, string> = {
    add: "Otorisasi PIN: Tambah Karyawan Baru",
    edit: "Otorisasi PIN: Edit Data Karyawan",
    delete: "Otorisasi PIN: Hapus/Nonaktifkan Karyawan",
  };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      <motion.div variants={up} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <Users className="h-5 w-5 text-cyan-500" /> Manajemen Karyawan
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Database karyawan, penugasan cabang, komisi, dan status keaktifan.</p>
        </div>
        {canAdd() && (
          <Button variant="primary" onClick={openAdd} className="shrink-0">
            <UserPlus className="h-4 w-4" /> Tambah Karyawan
          </Button>
        )}
      </motion.div>

      <motion.div variants={up} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        <Card className="glass-card"><CardContent className="p-3 sm:p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 dark:bg-white/5"><Users className="h-5 w-5 text-slate-400" /></div>
          <div><p className="text-xs text-slate-500">Total Karyawan</p><p className="text-2xl font-bold text-slate-900 dark:text-white">{employees.length}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-3 sm:p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15"><ShieldCheck className="h-5 w-5 text-emerald-500" /></div>
          <div><p className="text-xs text-slate-500">Karyawan Aktif</p><p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{totalActive}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-3 sm:p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/15"><Users className="h-5 w-5 text-cyan-500" /></div>
          <div><p className="text-xs text-slate-500">Rata-rata Gaji</p><p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{fmtRp(avgGaji)}</p></div>
        </CardContent></Card>
      </motion.div>

      <motion.div variants={up}>
        <Card className="glass-card">
          <CardHeader className="pb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Daftar Karyawan</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input placeholder="Cari nama, NIK, jabatan, HP..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-6">
            {/* Mobile: Stacked Cards */}
            <div className="flex flex-col gap-2.5 p-3 sm:hidden">
              {filtered.map((emp) => (
                <article key={emp.id} className="space-y-2 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-[10px] font-bold text-cyan-600 dark:text-cyan-300">{emp.foto || emp.nama.slice(0,2).toUpperCase()}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{emp.nama}</p>
                      <p className="text-[11px] text-slate-500">{emp.nik} · {emp.jabatan}</p>
                    </div>
                    <Badge variant="glass" className={cn("shrink-0 text-[10px]", STATUS_COLORS[emp.status])}>{emp.status}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                    <div className="flex justify-between"><span className="text-slate-500">Cabang</span><span className="text-slate-700 dark:text-slate-300">{emp.cabang}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">HP</span><span className="text-slate-700 dark:text-slate-300">{emp.hp}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Gaji</span><span className="tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(emp.gaji)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Komisi</span><span className="tabular-nums text-cyan-600 dark:text-cyan-400">{emp.komisi}%</span></div>
                  </div>
                  {(canEdit() || canDelete()) && (
                    <div className="flex justify-end gap-1">
                      {canEdit() && <Button variant="ghost" size="sm" onClick={() => openEdit(emp)} className="h-7 px-2 text-[10px]"><Pencil className="h-3 w-3" /> Edit</Button>}
                      {canDelete() && <Button variant="ghost" size="sm" onClick={() => openDelete(emp)} className="h-7 px-2 text-[10px] text-red-500"><Trash2 className="h-3 w-3" /> Hapus</Button>}
                    </div>
                  )}
                </article>
              ))}
              {filtered.length === 0 && <p className="py-6 text-center text-xs text-slate-500">Tidak ada karyawan ditemukan.</p>}
            </div>
            {/* Desktop: Data Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="pb-2 pr-4">NIK</th><th className="pb-2 pr-4">Nama</th><th className="pb-2 pr-4">Cabang</th>
                  <th className="pb-2 pr-4">Jabatan</th><th className="pb-2 pr-4">HP</th>
                  <th className="pb-2 pr-4">Status</th><th className="pb-2 pr-4 text-right">Gaji</th><th className="pb-2 pr-4 text-right">Komisi</th>
                  {(canEdit() || canDelete()) && <th className="pb-2 text-right">Aksi</th>}
                </tr></thead>
                <tbody>{filtered.map((emp) => (
                  <tr key={emp.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">{emp.nik}</td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-500/15 text-[10px] font-bold text-cyan-600 dark:text-cyan-300">{emp.foto || emp.nama.slice(0,2).toUpperCase()}</div>
                        {emp.nama}
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400"><MapPin className="inline h-3 w-3 mr-1" />{emp.cabang}</td>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400">{emp.jabatan}</td>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400"><Phone className="inline h-3 w-3 mr-1" />{emp.hp}</td>
                    <td className="py-2.5 pr-4"><Badge variant="glass" className={cn("text-[10px]", STATUS_COLORS[emp.status])}>{emp.status}</Badge></td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(emp.gaji)}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-cyan-600 dark:text-cyan-400">{emp.komisi}%</td>
                    {(canEdit() || canDelete()) && (
                      <td className="py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canEdit() && <Button variant="ghost" size="sm" onClick={() => openEdit(emp)} title="Edit Karyawan"><Pencil className="h-3.5 w-3.5" /></Button>}
                          {canDelete() && <Button variant="ghost" size="sm" onClick={() => openDelete(emp)} className="text-red-500 hover:text-red-700" title="Hapus Karyawan"><Trash2 className="h-3.5 w-3.5" /></Button>}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-sm text-slate-500">Tidak ada karyawan ditemukan.</td></tr>}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editId ? <Pencil className="h-5 w-5 text-cyan-500" /> : <UserPlus className="h-5 w-5 text-cyan-500" />}
              {editId ? "Edit Data Karyawan" : "Tambah Karyawan Baru"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="space-y-2"><Label>NIK</Label><Input value={form.nik} onChange={(e) => set("nik", e.target.value)} placeholder="BRB-007" /></div>
              <div className="space-y-2"><Label>Foto (Inisial)</Label><Input value={form.foto} onChange={(e) => set("foto", e.target.value)} placeholder="AS" maxLength={2} /></div>
            </div>
            <div className="space-y-2"><Label>Nama Lengkap</Label><Input value={form.nama} onChange={(e) => set("nama", e.target.value)} placeholder="Andi Saputra" /></div>
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="space-y-2"><Label>Cabang</Label><Select value={form.cabang} onChange={(e) => set("cabang", e.target.value)}><option value="Sudirman">Sudirman</option><option value="Kemang">Kemang</option><option value="Dago">Dago</option><option value="Seminyak">Seminyak</option></Select></div>
              <div className="space-y-2"><Label>Jabatan</Label><Select value={form.jabatan} onChange={(e) => set("jabatan", e.target.value)}><option value="Manager">Manager</option><option value="Senior Barber">Senior Barber</option><option value="Barber">Barber</option><option value="Junior Barber">Junior Barber</option><option value="Cashier">Cashier</option><option value="Receptionist">Receptionist</option></Select></div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="space-y-2"><Label>No. HP</Label><Input value={form.hp} onChange={(e) => set("hp", e.target.value)} placeholder="081234567890" /></div>
              <div className="space-y-2"><Label>Status</Label><Select value={form.status} onChange={(e) => set("status", e.target.value)}><option value="AKTIF">Aktif</option><option value="NONAKTIF">Nonaktif</option><option value="CUTI">Cuti</option></Select></div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="space-y-2"><Label>Gaji Pokok (Rp)</Label><Input type="number" value={form.gaji} onChange={(e) => set("gaji", Number(e.target.value))} /></div>
              <div className="space-y-2"><Label>Komisi (%)</Label><Input type="number" value={form.komisi} onChange={(e) => set("komisi", Number(e.target.value))} /></div>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <Button variant="primary" onClick={handleSave}>{editId ? "Simpan Perubahan" : "Tambah Karyawan"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <Trash2 className="h-5 w-5" /> Hapus / Nonaktifkan Karyawan?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Anda yakin ingin menghapus karyawan <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.nama}&rdquo;</span> (NIK: {delTarget?.nik})?
          </p>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <DialogClose asChild><Button variant="destructive" onClick={handleDelete}>Hapus Karyawan</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SupervisorPinModal
        open={pinModalOpen}
        onOpenChange={setPinModalOpen}
        actionId={`hrm_${pinAction}`}
        actionLabel={PIN_LABELS[pinAction]}
        onAuthorized={() => { pendingAction?.(); setPendingAction(null); }}
      />
    </motion.div>
  );
}
