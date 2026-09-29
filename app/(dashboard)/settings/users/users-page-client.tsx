"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus, Pencil, Trash2, Users, Shield, Building2,
  Search, UserCog, AlertTriangle, Lock, Eye, EyeOff, KeyRound,
  CheckCircle2, XCircle, LayoutDashboard, ShoppingCart, Truck, Boxes,
  Scissors, Wallet, BadgeDollarSign, Contact, ClipboardCheck,
  BarChart3, Settings,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { MenuModule } from "@/lib/auth/rbac";
import { USER_ROLES, ROLE_LABELS, MENU_MODULES, MENU_MODULE_LABELS, ACTION_CATEGORIES } from "@/lib/auth/rbac";
import { branches } from "@/lib/mock-data";
import { useWorkspace, type CustomRole } from "@/components/providers/workspace-provider";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface SysUser {
  id: string; name: string; phone: string; role: string; branchId: string; status: "active" | "inactive"; pin: string;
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

const PROTECTED_ROLES = new Set(["SUPER_ADMIN", "BRANCH_MANAGER"]);

const roleColor: Record<string, string> = {
  SUPER_ADMIN: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  AREA_MANAGER: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  BRANCH_MANAGER: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
  CASHIER: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  BARBER: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
};

function getInitials(name: string) { return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(); }
function branchName(id: string) { return branches.find((b) => b.id === id)?.name ?? "Semua Cabang"; }

const EMPTY_FORM: Omit<SysUser, "id"> = { name: "", phone: "", role: "CASHIER", branchId: "br-sudirman", status: "active", pin: "123456" };

const MODULE_ICON: Record<MenuModule, React.ElementType> = {
  dashboard: LayoutDashboard, pos: ShoppingCart, supply_chain: Truck, inventory: Boxes,
  hrm: Users, barber_portal: Scissors, finance: Wallet, assets: BadgeDollarSign,
  crm: Contact, quality_control: ClipboardCheck, reports: BarChart3, settings: Settings,
};

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn("relative px-4 py-2.5 text-sm font-semibold transition-colors rounded-xl",
      active ? "text-cyan-600 dark:text-cyan-300" : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white")}>
      {children}
      {active && <motion.span layoutId="tab-underline" className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-cyan-500" />}
    </button>
  );
}

export function UsersPageClient() {
  const {
    permissionMatrix, setRolePermissions,
    actionPermissionMatrix, setRoleActionPermissions,
    customRoles, addCustomRole, updateCustomRole, deleteCustomRole,
    allRoleKeys, getRoleLabel,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<"users" | "roles">("users");

  // User CRUD state
  const [list, setList] = useState<SysUser[]>(INITIAL_USERS);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<SysUser, "id">>(EMPTY_FORM);
  const [delTarget, setDelTarget] = useState<SysUser | null>(null);
  const [showPin, setShowPin] = useState(false);

  // Role CRUD state
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [roleEditId, setRoleEditId] = useState<string | null>(null);
  const [roleName, setRoleName] = useState("");
  const [rolePerms, setRolePerms] = useState<MenuModule[]>([]);
  const [roleActionPerms, setRoleActionPerms] = useState<string[]>([]);
  const [roleDelTarget, setRoleDelTarget] = useState<CustomRole | null>(null);

  const set = useCallback((field: string, value: unknown) => setForm((p) => ({ ...p, [field]: value })), []);

  // User CRUD handlers
  function openAdd() { setForm(EMPTY_FORM); setEditId(null); setDialogOpen(true); }
  function openEdit(u: SysUser) { setForm({ ...u }); setEditId(u.id); setDialogOpen(true); }
  function handleSave() {
    if (!form.name.trim() || !form.phone.trim()) return;
    if (editId) {
      setList((p) => p.map((u) => (u.id === editId ? { ...u, ...form } : u)));
    } else {
      setList((p) => [...p, { id: `u-${Date.now()}`, ...form }]);
    }
    setDialogOpen(false);
  }
  function handleDelete() {
    if (delTarget) setList((p) => p.filter((u) => u.id !== delTarget.id));
    setDelTarget(null);
  }

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase();
    return list.filter((u) => u.name.toLowerCase().includes(q) || u.phone.includes(q) || getRoleLabel(u.role).toLowerCase().includes(q));
  }, [list, search, getRoleLabel]);

  // Role CRUD handlers
  function openRoleAdd() { setRoleEditId(null); setRoleName(""); setRolePerms([]); setRoleActionPerms([]); setRoleDialogOpen(true); }
  function openRoleEdit(r: CustomRole) { setRoleEditId(r.id); setRoleName(r.label); setRolePerms([...r.permissions]); setRoleActionPerms([...(r.actionPermissions ?? [])]); setRoleDialogOpen(true); }
  function openRoleEditBuiltIn(key: string) {
    setRoleEditId(key); setRoleName(ROLE_LABELS[key as keyof typeof ROLE_LABELS] ?? key);
    setRolePerms([...(permissionMatrix[key] ?? [])]); setRoleActionPerms([...(actionPermissionMatrix[key] ?? [])]); setRoleDialogOpen(true);
  }
  function togglePerm(m: MenuModule) { setRolePerms((p) => p.includes(m) ? p.filter((x) => x !== m) : [...p, m]); }
  function selectAllPerms() { setRolePerms([...MENU_MODULES]); }
  function clearAllPerms() { setRolePerms([]); }
  function toggleActionPerm(actionId: string) { setRoleActionPerms((p) => p.includes(actionId) ? p.filter((x) => x !== actionId) : [...p, actionId]); }
  function selectAllActionPerms() { const allIds = ACTION_CATEGORIES.flatMap(c => c.actions.map(a => a.id)); setRoleActionPerms([...allIds]); }
  function clearAllActionPerms() { setRoleActionPerms([]); }
  function handleRoleSave() {
    if (!roleName.trim()) return;
    if (roleEditId && customRoles.some((r) => r.id === roleEditId)) {
      updateCustomRole(roleEditId, { label: roleName, permissions: rolePerms, actionPermissions: roleActionPerms });
      setRolePermissions(roleEditId, rolePerms);
      setRoleActionPermissions(roleEditId, roleActionPerms);
    } else if (roleEditId && (USER_ROLES as readonly string[]).includes(roleEditId)) {
      setRolePermissions(roleEditId, rolePerms);
      setRoleActionPermissions(roleEditId, roleActionPerms);
    } else {
      const slug = roleName.toUpperCase().replace(/\s+/g, "_");
      addCustomRole({ name: slug, label: roleName, permissions: rolePerms, actionPermissions: roleActionPerms });
    }
    setRoleDialogOpen(false);
  }
  function handleRoleDelete() {
    if (roleDelTarget) deleteCustomRole(roleDelTarget.id);
    setRoleDelTarget(null);
  }

  const totalUsers = list.length;
  const activeUsers = list.filter((u) => u.status === "active").length;
  const totalRoles = allRoleKeys.length;

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      {/* Header */}
      <motion.div variants={up} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Pengguna & Role</h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Kelola akses pengguna dan hak akses modul ERP</p>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={up} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card className="glass-card border-0"><CardContent className="flex items-center gap-3 p-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/15"><Users className="h-5 w-5 text-cyan-500" /></div>
          <div><p className="text-2xl font-bold text-slate-900 dark:text-white">{totalUsers}</p><p className="text-[11px] text-slate-500">Total Pengguna</p></div>
        </CardContent></Card>
        <Card className="glass-card border-0"><CardContent className="flex items-center gap-3 p-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15"><CheckCircle2 className="h-5 w-5 text-emerald-500" /></div>
          <div><p className="text-2xl font-bold text-slate-900 dark:text-white">{activeUsers}</p><p className="text-[11px] text-slate-500">Aktif</p></div>
        </CardContent></Card>
        <Card className="glass-card border-0"><CardContent className="flex items-center gap-3 p-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/15"><Shield className="h-5 w-5 text-violet-500" /></div>
          <div><p className="text-2xl font-bold text-slate-900 dark:text-white">{totalRoles}</p><p className="text-[11px] text-slate-500">Total Role</p></div>
        </CardContent></Card>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={up} className="flex gap-1 rounded-2xl border border-white/20 bg-white/5 p-1 dark:bg-black/20">
        <TabBtn active={activeTab === "users"} onClick={() => setActiveTab("users")}>
          <span className="flex items-center gap-2"><Users className="h-4 w-4" /> Daftar Pengguna</span>
        </TabBtn>
        <TabBtn active={activeTab === "roles"} onClick={() => setActiveTab("roles")}>
          <span className="flex items-center gap-2"><KeyRound className="h-4 w-4" /> Manajemen Peran &amp; Hak Akses</span>
        </TabBtn>
      </motion.div>

      {/* TAB 1: USERS */}
      {activeTab === "users" && (
        <motion.div variants={up}>
          <Card className="glass-card border-0">
            <CardContent className="p-0">
              <div className="flex items-center gap-3 border-b border-white/10 p-4">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input placeholder="Cari nama, no. HP, atau role..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
                </div>
                <Button variant="primary" onClick={openAdd} className="shrink-0"><Plus className="h-4 w-4" /> Tambah</Button>
              </div>
              {/* Mobile: Stacked Cards */}
              <div className="flex flex-col gap-2.5 p-3 sm:hidden">
                {filteredUsers.map((u) => (
                  <article key={u.id} className="space-y-2 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-[11px] font-bold text-white">{getInitials(u.name)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{u.name}</p>
                        <p className="text-[11px] text-slate-500">{u.phone}</p>
                      </div>
                      <Badge variant={u.status === "active" ? "success" : "warning"} className="shrink-0 text-[10px]">{u.status === "active" ? "Aktif" : "Nonaktif"}</Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="glass" className={cn("text-[11px] font-medium", roleColor[u.role] ?? "")}>{getRoleLabel(u.role)}</Badge>
                      <span className="text-[10px] text-slate-500">{branchName(u.branchId)}</span>
                    </div>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(u)} className="h-7 px-2 text-[10px]"><Pencil className="h-3 w-3" /> Edit</Button>
                      <Button variant="ghost" size="sm" onClick={() => setDelTarget(u)} className="h-7 px-2 text-[10px] text-red-500"><Trash2 className="h-3 w-3" /> Hapus</Button>
                    </div>
                  </article>
                ))}
                {filteredUsers.length === 0 && <p className="py-6 text-center text-xs text-slate-500">Tidak ada pengguna ditemukan.</p>}
              </div>
              {/* Desktop: Data Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-white/10 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Pengguna</th><th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3 hidden md:table-cell">Cabang</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th>
                  </tr></thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-4 py-3"><div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-[11px] font-bold text-white">{getInitials(u.name)}</span>
                          <div><p className="font-medium text-slate-900 dark:text-white">{u.name}</p><p className="text-xs text-slate-500">{u.phone}</p></div>
                        </div></td>
                        <td className="px-4 py-3"><Badge variant="glass" className={cn("text-[11px] font-medium", roleColor[u.role] ?? "")}>{getRoleLabel(u.role)}</Badge></td>
                        <td className="px-4 py-3 hidden md:table-cell"><span className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400"><Building2 className="h-3 w-3" /> {branchName(u.branchId)}</span></td>
                        <td className="px-4 py-3"><Badge variant={u.status === "active" ? "success" : "warning"}>{u.status === "active" ? "Aktif" : "Nonaktif"}</Badge></td>
                        <td className="px-4 py-3 text-right"><div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(u)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDelTarget(u)} className="text-red-500 hover:text-red-700"><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div></td>
                      </tr>))}
                    {filteredUsers.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">Tidak ada pengguna ditemukan.</td></tr>}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* User Add/Edit Dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader><DialogTitle className="flex items-center gap-2"><UserCog className="h-5 w-5 text-cyan-500" /> {editId ? "Edit Pengguna" : "Tambah Pengguna Baru"}</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-1.5"><Label htmlFor="u-name">Nama Lengkap</Label><Input id="u-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="John Doe" /></div>
                <div className="space-y-1.5"><Label htmlFor="u-phone">No. HP</Label><Input id="u-phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+62 812-..." /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label htmlFor="u-role">Role / Peran</Label>
                    <Select id="u-role" value={form.role} onChange={(e) => set("role", e.target.value)}>
                      {allRoleKeys.map((r) => <option key={r} value={r}>{getRoleLabel(r)}</option>)}
                    </Select></div>
                  <div className="space-y-1.5"><Label htmlFor="u-branch">Cabang Penugasan</Label>
                    <Select id="u-branch" value={form.branchId} onChange={(e) => set("branchId", e.target.value)}>
                      <option value="all">Semua Cabang</option>
                      {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </Select></div>
                </div>
                <div className="space-y-1.5"><Label htmlFor="u-pin">PIN 6 Digit</Label>
                  <div className="relative"><Input id="u-pin" type={showPin ? "text" : "password"} maxLength={6} inputMode="numeric" value={form.pin} onChange={(e) => set("pin", e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" className="pr-10" />
                    <button type="button" onClick={() => setShowPin((p) => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">{showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                  </div></div>
                <div className="space-y-1.5"><Label htmlFor="u-status">Status</Label>
                  <Select id="u-status" value={form.status} onChange={(e) => set("status", e.target.value as "active" | "inactive")}><option value="active">Aktif</option><option value="inactive">Nonaktif</option></Select></div>
              </div>
              <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><Button variant="primary" onClick={handleSave}>{editId ? "Simpan Perubahan" : "Tambah Pengguna"}</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Confirmation */}
          <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400"><AlertTriangle className="h-5 w-5" /> Nonaktifkan Pengguna?</DialogTitle></DialogHeader>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Anda yakin ingin menghapus pengguna <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</span>?</p>
              <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={handleDelete}>Hapus</Button></DialogClose></DialogFooter>
            </DialogContent>
          </Dialog>
        </motion.div>
      )}

      {/* TAB 2: ROLES & PERMISSIONS */}
      {activeTab === "roles" && (
        <motion.div variants={up} className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Atur modul yang dapat diakses oleh setiap peran. Perubahan berlaku instan di Sidebar.</p>
            <Button variant="primary" onClick={openRoleAdd} className="shrink-0"><Plus className="h-4 w-4" /> Tambah Peran Baru</Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {allRoleKeys.map((key) => {
              const isBuiltIn = (USER_ROLES as readonly string[]).includes(key);
              const isProtected = PROTECTED_ROLES.has(key);
              const perms = permissionMatrix[key] ?? [];
              const actPerms = actionPermissionMatrix[key] ?? [];
              const colorKey = isBuiltIn ? key : "BARBER";
              return (
                <Card key={key} className="glass-card border-0 group">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className={cn("grid h-9 w-9 place-items-center rounded-xl", roleColor[colorKey] ?? "bg-slate-500/15 text-slate-500")}><Shield className="h-4 w-4" /></div>
                        <div><p className="font-semibold text-slate-900 dark:text-white text-sm">{getRoleLabel(key)}</p><p className="text-[10px] text-slate-500">{perms.length}/{MENU_MODULES.length} modul · {actPerms.length}/{ACTION_CATEGORIES.flatMap(c => c.actions).length} aksi</p></div>
                      </div>
                      <div className="flex gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="sm" onClick={() => isBuiltIn ? openRoleEditBuiltIn(key) : openRoleEdit(customRoles.find((r) => r.id === key)!)}><Pencil className="h-3.5 w-3.5" /></Button>
                        {!isProtected && (
                          <Button variant="ghost" size="sm" onClick={() => { const cr = customRoles.find((r) => r.id === key); if (cr) setRoleDelTarget(cr); }} className="text-red-500 hover:text-red-700"><Trash2 className="h-3.5 w-3.5" /></Button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {MENU_MODULES.map((m) => {
                        const has = perms.includes(m);
                        return (
                          <span key={m} className={cn("inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-medium transition-colors",
                            has ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400" : "bg-slate-200/50 text-slate-400 dark:bg-white/5 dark:text-slate-600 line-through")}>
                            {has ? <CheckCircle2 className="h-2.5 w-2.5" /> : <XCircle className="h-2.5 w-2.5" />}
                            {MENU_MODULE_LABELS[m]}
                          </span>);
                      })}
                    </div>
                    {isProtected && <div className="flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400"><Lock className="h-3 w-3" /> Peran ini dilindungi, tidak dapat dihapus</div>}
                  </CardContent>
                </Card>);
            })}
          </div>

          {/* Role Add/Edit Dialog */}
          <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
            <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-cyan-500" /> {roleEditId ? "Edit Peran" : "Tambah Peran Baru"}</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-1.5"><Label htmlFor="role-name">Nama Peran</Label>
                  <Input id="role-name" value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="Contoh: Supervisor" disabled={roleEditId !== null && PROTECTED_ROLES.has(roleEditId)} /></div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between"><Label>Hak Akses Modul</Label>
                    <div className="flex gap-2"><Button variant="ghost" size="sm" onClick={selectAllPerms} className="text-[11px] h-7">Pilih Semua</Button>
                      <Button variant="ghost" size="sm" onClick={clearAllPerms} className="text-[11px] h-7">Hapus Semua</Button></div></div>
                  <div className="grid grid-cols-2 gap-2">
                    {MENU_MODULES.map((m) => {
                      const Icon = MODULE_ICON[m]; const has = rolePerms.includes(m);
                      return (
                        <button key={m} type="button" onClick={() => togglePerm(m)} className={cn("flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition-all",
                          has ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" : "border-white/10 bg-white/5 text-slate-500 hover:bg-white/10 dark:bg-black/20 dark:text-slate-400")}>
                          {has ? <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-500" /> : <XCircle className="h-4 w-4 shrink-0 text-slate-400" />}
                          <Icon className="h-4 w-4 shrink-0" /><span className="font-medium">{MENU_MODULE_LABELS[m]}</span>
                        </button>);
                    })}
                  </div>
                </div>

                {/* ─── Action Permissions ─── */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-semibold">Izin Aksi Kritis (Action Permissions)</Label>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={selectAllActionPerms} className="text-[11px] h-7">Pilih Semua</Button>
                      <Button variant="ghost" size="sm" onClick={clearAllActionPerms} className="text-[11px] h-7">Hapus Semua</Button>
                    </div>
                  </div>
                  {ACTION_CATEGORIES.map((cat) => (
                    <div key={cat.id} className="rounded-xl border border-white/10 bg-white/3 p-3 space-y-2 dark:bg-black/10">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{cat.label}</p>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {cat.actions.map((a) => {
                          const has = roleActionPerms.includes(a.id);
                          return (
                            <button key={a.id} type="button" onClick={() => toggleActionPerm(a.id)}
                              className={cn("flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs transition-all",
                                has ? "border-amber-400/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" : "border-white/10 bg-white/5 text-slate-500 hover:bg-white/10 dark:bg-black/20 dark:text-slate-400")}>
                              {has ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-500" /> : <XCircle className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                              <span className="flex-1 font-medium leading-tight">{a.label}</span>
                              {a.description && <span className="shrink-0 rounded-md bg-amber-400/10 px-1.5 py-0.5 text-[9px] text-amber-600 dark:text-amber-400">PIN</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
                <Button variant="primary" onClick={handleRoleSave}>{roleEditId ? "Simpan Perubahan" : "Tambah Peran"}</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Role Delete Confirmation */}
          <Dialog open={!!roleDelTarget} onOpenChange={(o) => { if (!o) setRoleDelTarget(null); }}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400"><AlertTriangle className="h-5 w-5" /> Hapus Peran?</DialogTitle></DialogHeader>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Anda yakin ingin menghapus peran <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{roleDelTarget?.label}&rdquo;</span>? Pengguna dengan peran ini akan kehilangan akses menu.</p>
              <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
                <DialogClose asChild><Button variant="destructive" onClick={handleRoleDelete}>Hapus Peran</Button></DialogClose></DialogFooter>
            </DialogContent>
          </Dialog>
        </motion.div>
      )}
    </motion.div>
  );
}
