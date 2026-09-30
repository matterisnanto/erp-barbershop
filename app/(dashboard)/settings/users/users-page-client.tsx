"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus, Pencil, Trash2, Users, Shield,
  Search, AlertTriangle, Lock, KeyRound,
  CheckCircle2, XCircle, LayoutDashboard, ShoppingCart, Truck, Boxes,
  Scissors, Wallet, BadgeDollarSign, Contact, ClipboardCheck,
  BarChart3, Settings,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import type { MenuModule } from "@/lib/auth/rbac";
import { USER_ROLES, ROLE_LABELS, MENU_MODULES, MENU_MODULE_LABELS, ACTION_CATEGORIES } from "@/lib/auth/rbac";
import { branches } from "@/lib/mock-data";
import { useWorkspace, type CustomRole } from "@/components/providers/workspace-provider";
import { UserKpiSummary } from "@/components/settings/users/user-kpi-summary";
import { UserMobileList, type UserRecord } from "@/components/settings/users/user-mobile-list";
import { UserDesktopTable } from "@/components/settings/users/user-desktop-table";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

const INITIAL_USERS: UserRecord[] = [
  { id:"u-001", name:"Andi Wijaya", email:"andi@barberx.id", phone:"+62 812-3456-0001", role:"SUPER_ADMIN", branchId:"br-sudirman", status:"active", pin:"123456", lastLogin:"Hari ini, 08:12" },
  { id:"u-002", name:"Rina Marlina", email:"rina@barberx.id", phone:"+62 812-3456-0002", role:"BRANCH_MANAGER", branchId:"br-kemang", status:"active", pin:"654321", lastLogin:"Hari ini, 07:45" },
  { id:"u-003", name:"Budi Santoso", email:"budi@barberx.id", phone:"+62 812-3456-0003", role:"BRANCH_MANAGER", branchId:"br-dago", status:"active", pin:"112233", lastLogin:"Kemarin, 18:30" },
  { id:"u-004", name:"Ketut Darma", email:"ketut@barberx.id", phone:"+62 812-3456-0004", role:"AREA_MANAGER", branchId:"br-seminyak", status:"active", pin:"334455", lastLogin:"Hari ini, 09:00" },
  { id:"u-005", name:"Sari Dewi", email:"sari@barberx.id", phone:"+62 812-3456-0005", role:"CASHIER", branchId:"br-sudirman", status:"active", pin:"111222", lastLogin:"Hari ini, 08:00" },
  { id:"u-006", name:"Rizky Pratama", email:"rizky@barberx.id", phone:"+62 812-3456-0006", role:"BARBER", branchId:"br-sudirman", status:"active", pin:"222333", lastLogin:"Hari ini, 07:30" },
  { id:"u-007", name:"Fajar Nugroho", email:"fajar@barberx.id", phone:"+62 812-3456-0007", role:"BARBER", branchId:"br-sudirman", status:"active", pin:"444555", lastLogin:"Hari ini, 08:15" },
  { id:"u-008", name:"Dimas Saputra", email:"dimas@barberx.id", phone:"+62 812-3456-0008", role:"BARBER", branchId:"br-kemang", status:"active", pin:"555666", lastLogin:"Kemarin, 17:00" },
  { id:"u-009", name:"Agus Setiawan", email:"agus@barberx.id", phone:"+62 812-3456-0009", role:"CASHIER", branchId:"br-dago", status:"inactive", pin:"777888", lastLogin:"3 hari lalu" },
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
function branchLabel(id: string) { return branches.find((b) => b.id === id)?.name ?? "Semua Cabang"; }
const EMPTY_FORM: Omit<UserRecord, "id"> = { name: "", email: "", phone: "", role: "CASHIER", branchId: "br-sudirman", status: "active", pin: "123456", lastLogin: "" };
const MODULE_ICON: Record<MenuModule, React.ElementType> = { dashboard: LayoutDashboard, pos: ShoppingCart, supply_chain: Truck, inventory: Boxes, hrm: Users, barber_portal: Scissors, finance: Wallet, assets: BadgeDollarSign, crm: Contact, quality_control: ClipboardCheck, reports: BarChart3, settings: Settings };
function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (<button onClick={onClick} className={cn("flex-1 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all", active ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300")}>{children}</button>);
}

export function UsersPageClient() {
  const { permissionMatrix, setRolePermissions, actionPermissionMatrix, setRoleActionPermissions, customRoles, addCustomRole, deleteCustomRole, allRoleKeys, getRoleLabel } = useWorkspace();
  const [activeTab, setActiveTab] = useState<"users" | "roles">("users");
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("ALL");
  const [filterBranch, setFilterBranch] = useState("ALL");
  const [list, setList] = useState<UserRecord[]>(INITIAL_USERS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [delTarget, setDelTarget] = useState<UserRecord | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [roleEditId, setRoleEditId] = useState<string | null>(null);
  const [roleName, setRoleName] = useState("");
  const [rolePerms, setRolePerms] = useState<MenuModule[]>([]);
  const [roleActionPerms, setRoleActionPerms] = useState<string[]>([]);
  const [roleDelTarget, setRoleDelTarget] = useState<CustomRole | null>(null);

  const filteredUsers = useMemo(() => list.filter((u) => {
    const s = search.toLowerCase();
    return (!s || u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s) || u.phone.includes(s)) && (filterRole === "ALL" || u.role === filterRole) && (filterBranch === "ALL" || u.branchId === filterBranch);
  }), [list, search, filterRole, filterBranch]);
  const totalUsers = list.length;
  const activeUsers = list.filter((u) => u.status === "active").length;
  const totalRoles = allRoleKeys.length;
  const activePins = list.filter((u) => u.status === "active" && u.pin).length;

  function openAdd() { setEditId(null); setForm(EMPTY_FORM); setDialogOpen(true); }
  function openEdit(u: UserRecord) { setEditId(u.id); setForm({ name: u.name, email: u.email, phone: u.phone, role: u.role, branchId: u.branchId, status: u.status, pin: u.pin, lastLogin: u.lastLogin }); setDialogOpen(true); }
  function handleSave() { if (editId) { setList((p) => p.map((u) => (u.id === editId ? { ...u, ...form } : u))); } else { setList((p) => [...p, { id: "u-" + Date.now(), ...form }]); } setDialogOpen(false); }
  function handleDelete() { if (delTarget) setList((p) => p.filter((u) => u.id !== delTarget.id)); setDelTarget(null); }
  function openRoleAdd() { setRoleEditId(null); setRoleName(""); setRolePerms([]); setRoleActionPerms([]); setRoleDialogOpen(true); }
  function openRoleEditBuiltIn(key: string) { setRoleEditId(key); setRoleName(ROLE_LABELS[key as keyof typeof ROLE_LABELS] ?? key); setRolePerms([...(permissionMatrix[key] ?? [])]); setRoleActionPerms([...(actionPermissionMatrix[key] ?? [])]); setRoleDialogOpen(true); }
  function openRoleEdit(cr: CustomRole) { setRoleEditId(cr.id); setRoleName(cr.label); setRolePerms([...cr.permissions]); setRoleActionPerms([...(cr.actionPermissions ?? [])]); setRoleDialogOpen(true); }
  function togglePerm(m: MenuModule) { setRolePerms((p) => p.includes(m) ? p.filter((x) => x !== m) : [...p, m]); }
  function toggleActionPerm(id: string) { setRoleActionPerms((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]); }
  function selectAllPerms() { setRolePerms([...MENU_MODULES]); }
  function clearAllPerms() { setRolePerms([]); }
  function selectAllActionPerms() { setRoleActionPerms(ACTION_CATEGORIES.flatMap((c) => c.actions.map((a) => a.id))); }
  function clearAllActionPerms() { setRoleActionPerms([]); }
  function handleRoleSave() {
    if (roleEditId && (USER_ROLES as readonly string[]).includes(roleEditId)) { setRolePermissions(roleEditId, rolePerms); setRoleActionPermissions(roleEditId, roleActionPerms); }
    else if (roleEditId) { const cr = customRoles.find((r) => r.id === roleEditId); if (cr) { addCustomRole({ name: cr.name, label: cr.label, permissions: rolePerms, actionPermissions: roleActionPerms }); deleteCustomRole(roleEditId); } }
    else { addCustomRole({ name: roleName.toUpperCase().replace(/\s+/g, "_"), label: roleName, permissions: rolePerms, actionPermissions: roleActionPerms }); }
    setRoleDialogOpen(false);
  }
  function handleRoleDelete() { if (roleDelTarget) deleteCustomRole(roleDelTarget.id); setRoleDelTarget(null); }

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      <motion.div variants={up} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div>
          <h1 className="text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Pengguna &amp; Hak Akses / RBAC</h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Kelola akses pengguna dan hak akses modul ERP</p>
        </div>
        <div className="flex gap-2">
          <Button variant="primary" onClick={openAdd} className="flex-1 sm:flex-initial"><Plus className="h-4 w-4" /> <span className="sm:inline">Tambah Pengguna</span></Button>
          <Button variant="outline" onClick={openRoleAdd} className="flex-1 sm:flex-initial glass-button"><Plus className="h-4 w-4" /> <span className="sm:inline">Buat Role</span></Button>
        </div>
      </motion.div>

      <motion.div variants={up}><UserKpiSummary totalUsers={totalUsers} activeUsers={activeUsers} totalRoles={totalRoles} activePins={activePins} /></motion.div>

      <motion.div variants={up} className="flex gap-1 rounded-2xl border border-white/20 bg-white/5 p-1 dark:bg-black/20">
        <TabBtn active={activeTab === "users"} onClick={() => setActiveTab("users")}><Users className="h-4 w-4" /> <span className="hidden xs:inline">Daftar Pengguna</span><span className="xs:hidden">Pengguna</span></TabBtn>
        <TabBtn active={activeTab === "roles"} onClick={() => setActiveTab("roles")}><KeyRound className="h-4 w-4" /> <span className="hidden xs:inline">Manajemen Peran</span><span className="xs:hidden">Peran</span></TabBtn>
      </motion.div>

      {/* ─── TAB: USERS ─── */}
      {activeTab === "users" && (
        <motion.div variants={up}>
          <Card className="glass-card border-0"><CardContent className="p-0">
            <div className="space-y-2.5 border-b border-white/10 p-3 sm:p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input placeholder="Cari nama, email, atau no. HP..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 w-full" />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} className="w-full sm:w-44">
                  <option value="ALL">Semua Role</option>
                  {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
                <Select value={filterBranch} onChange={(e) => setFilterBranch(e.target.value)} className="w-full sm:w-44">
                  <option value="ALL">Semua Cabang</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </div>
            </div>
            <div className="p-3 sm:p-0">
              <UserMobileList users={filteredUsers} roleLabel={getRoleLabel} roleColor={roleColor} branchName={branchLabel} initials={getInitials} onEdit={openEdit} onDelete={setDelTarget} onChangeRole={(u) => openEdit(u)} onResetPin={openEdit} />
            </div>
            <div className="p-3 sm:p-0">
              <UserDesktopTable users={filteredUsers} roleLabel={getRoleLabel} roleColor={roleColor} branchName={branchLabel} initials={getInitials} onEdit={openEdit} onDelete={setDelTarget} />
            </div>
          </CardContent></Card>

          {/* User Form Dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="w-[92vw] max-w-lg rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
              <DialogHeader><DialogTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-cyan-500" /> {editId ? "Edit Pengguna" : "Tambah Pengguna Baru"}</DialogTitle></DialogHeader>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
                <div className="space-y-1.5"><Label htmlFor="u-name">Nama Lengkap</Label><Input id="u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama lengkap" /></div>
                <div className="space-y-1.5"><Label htmlFor="u-email">Email</Label><Input id="u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@barberx.id" /></div>
                <div className="space-y-1.5"><Label htmlFor="u-phone">No. WhatsApp</Label><Input id="u-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+62 812-xxxx-xxxx" /></div>
                <div className="space-y-1.5"><Label htmlFor="u-pin">PIN</Label><Input id="u-pin" value={form.pin} onChange={(e) => setForm({ ...form, pin: e.target.value })} placeholder="6 digit PIN" /></div>
                <div className="space-y-1.5"><Label htmlFor="u-role">Role</Label>
                  <Select id="u-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{allRoleKeys.map((k) => <option key={k} value={k}>{getRoleLabel(k)}</option>)}</Select></div>
                <div className="space-y-1.5"><Label htmlFor="u-branch">Cabang Penugasan</Label>
                  <Select id="u-branch" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></div>
              </div>
              <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><Button variant="primary" onClick={handleSave}>{editId ? "Simpan" : "Tambah"}</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          {/* User Delete */}
          <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400"><AlertTriangle className="h-5 w-5" /> Hapus Pengguna?</DialogTitle></DialogHeader>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Hapus pengguna <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</span>?</p>
              <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={handleDelete}>Hapus</Button></DialogClose></DialogFooter>
            </DialogContent>
          </Dialog>
        </motion.div>
      )}

      {/* ─── TAB: ROLES ─── */}
      {activeTab === "roles" && (
        <motion.div variants={up} className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Atur modul yang dapat diakses oleh setiap peran.</p>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {allRoleKeys.map((key) => {
              const isBuiltIn = (USER_ROLES as readonly string[]).includes(key);
              const isProtected = PROTECTED_ROLES.has(key);
              const perms = permissionMatrix[key] ?? [];
              const actPerms = actionPermissionMatrix[key] ?? [];
              const colorKey = isBuiltIn ? key : "BARBER";
              return (
                <Card key={key} className="glass-card border-0 group"><CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className={cn("grid h-9 w-9 place-items-center rounded-xl", roleColor[colorKey] ?? "")}><Shield className="h-4 w-4" /></div>
                      <div><p className="font-semibold text-slate-900 dark:text-white text-sm">{getRoleLabel(key)}</p>
                        <p className="text-[10px] text-slate-500">{perms.length}/{MENU_MODULES.length} modul · {actPerms.length}/{ACTION_CATEGORIES.flatMap((c) => c.actions).length} aksi</p></div>
                    </div>
                    <div className="flex gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" onClick={() => isBuiltIn ? openRoleEditBuiltIn(key) : openRoleEdit(customRoles.find((r) => r.id === key)!)}><Pencil className="h-3.5 w-3.5" /></Button>
                      {!isProtected && <Button variant="ghost" size="sm" onClick={() => { const cr = customRoles.find((r) => r.id === key); if (cr) setRoleDelTarget(cr); }} className="text-red-500"><Trash2 className="h-3.5 w-3.5" /></Button>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MENU_MODULES.map((m) => { const has = perms.includes(m); return (
                      <span key={m} className={cn("inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-medium", has ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400" : "bg-slate-200/50 text-slate-400 dark:bg-white/5 dark:text-slate-600 line-through")}>{has ? <CheckCircle2 className="h-2.5 w-2.5" /> : <XCircle className="h-2.5 w-2.5" />}{MENU_MODULE_LABELS[m]}</span>);
                    })}
                  </div>
                  {isProtected && <div className="flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400"><Lock className="h-3 w-3" /> Dilindungi</div>}
                </CardContent></Card>
              );
            })}
          </div>

          {/* Role Form Dialog */}
          <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
            <DialogContent className="w-[92vw] max-w-3xl rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
              <DialogHeader><DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-cyan-500" /> {roleEditId ? "Edit Peran" : "Tambah Peran Baru"}</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-1.5"><Label>Nama Peran</Label><Input value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="Contoh: Supervisor" disabled={roleEditId !== null && PROTECTED_ROLES.has(roleEditId)} /></div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between"><Label>Hak Akses Modul</Label>
                    <div className="flex gap-2"><Button variant="ghost" size="sm" onClick={selectAllPerms} className="text-[11px] h-7">Pilih Semua</Button><Button variant="ghost" size="sm" onClick={clearAllPerms} className="text-[11px] h-7">Hapus Semua</Button></div></div>
                  {/* Desktop */}
                  <div className="hidden sm:grid grid-cols-2 gap-2">
                    {MENU_MODULES.map((m) => { const Icon = MODULE_ICON[m]; const has = rolePerms.includes(m); return (
                      <button key={m} type="button" onClick={() => togglePerm(m)} className={cn("flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition-all", has ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" : "border-white/10 bg-white/5 text-slate-500 hover:bg-white/10 dark:bg-black/20 dark:text-slate-400")}>
                        {has ? <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-500" /> : <XCircle className="h-4 w-4 shrink-0 text-slate-400" />}<Icon className="h-4 w-4 shrink-0" /><span className="font-medium">{MENU_MODULE_LABELS[m]}</span></button>);})}
                  </div>
                  {/* Mobile */}
                  <div className="sm:hidden space-y-2">
                    {MENU_MODULES.map((m) => { const Icon = MODULE_ICON[m]; const has = rolePerms.includes(m); return (
                      <AccordionItem key={m} className="border border-white/15">
                        <AccordionTrigger badge={<span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-full", has ? "bg-cyan-500/20 text-cyan-600" : "bg-slate-200/50 text-slate-400")}>{has ? "Aktif" : "Off"}</span>}>
                          <Icon className="h-4 w-4 shrink-0 text-slate-500" /> {MENU_MODULE_LABELS[m]}</AccordionTrigger>
                        <AccordionContent><div className="flex items-center justify-between gap-3 rounded-lg bg-white/5 dark:bg-black/20 p-3"><span className="text-xs text-slate-600 dark:text-slate-400">Aktifkan modul ini</span><Switch checked={has} onCheckedChange={() => togglePerm(m)} /></div></AccordionContent>
                      </AccordionItem>);})}
                  </div>
                </div>

                {/* Action Permissions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between"><Label className="text-sm font-semibold">Izin Aksi Kritis</Label>
                    <div className="flex gap-2"><Button variant="ghost" size="sm" onClick={selectAllActionPerms} className="text-[11px] h-7">Pilih Semua</Button><Button variant="ghost" size="sm" onClick={clearAllActionPerms} className="text-[11px] h-7">Hapus Semua</Button></div></div>
                  <div className="hidden sm:block space-y-2">
                    {ACTION_CATEGORIES.map((cat) => (<div key={cat.id} className="rounded-xl border border-white/10 bg-white/3 p-3 space-y-2 dark:bg-black/10">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{cat.label}</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {cat.actions.map((a) => { const has = roleActionPerms.includes(a.id); return (
                          <button key={a.id} type="button" onClick={() => toggleActionPerm(a.id)} className={cn("flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs transition-all", has ? "border-amber-400/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" : "border-white/10 bg-white/5 text-slate-500 hover:bg-white/10 dark:bg-black/20 dark:text-slate-400")}>
                            {has ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-500" /> : <XCircle className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                            <span className="flex-1 font-medium leading-tight">{a.label}</span>
                            {a.description && <span className="shrink-0 rounded-md bg-amber-400/10 px-1.5 py-0.5 text-[9px] text-amber-600">PIN</span>}</button>);})}
                      </div></div>))}
                  </div>
                  <div className="sm:hidden space-y-2">
                    {ACTION_CATEGORIES.map((cat) => { const ac = cat.actions.filter((a) => roleActionPerms.includes(a.id)).length; return (
                      <AccordionItem key={cat.id} className="border border-white/15">
                        <AccordionTrigger badge={<span className="text-[10px] font-medium text-amber-600">{ac}/{cat.actions.length}</span>}>{cat.label}</AccordionTrigger>
                        <AccordionContent><div className="space-y-1">
                          {cat.actions.map((a) => { const has = roleActionPerms.includes(a.id); return (
                            <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 dark:bg-black/20 p-2.5">
                              <div className="min-w-0 flex-1"><span className="text-xs font-medium text-slate-700 dark:text-slate-300 line-clamp-1">{a.label}</span>{a.description && <span className="text-[9px] text-amber-500">PIN</span>}</div>
                              <Switch checked={has} onCheckedChange={() => toggleActionPerm(a.id)} /></div>);})}
                        </div></AccordionContent>
                      </AccordionItem>);})}
                  </div>
                </div>
              </div>
              <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><Button variant="primary" onClick={handleRoleSave}>{roleEditId ? "Simpan" : "Tambah"}</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={!!roleDelTarget} onOpenChange={(o) => { if (!o) setRoleDelTarget(null); }}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400"><AlertTriangle className="h-5 w-5" /> Hapus Peran?</DialogTitle></DialogHeader>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Hapus peran <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{roleDelTarget?.label}&rdquo;</span>?</p>
              <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={handleRoleDelete}>Hapus</Button></DialogClose></DialogFooter>
            </DialogContent>
          </Dialog>
        </motion.div>
      )}
    </motion.div>
  );
}

