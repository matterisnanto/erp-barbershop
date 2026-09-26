"use client";

import { motion } from "framer-motion";
import { Users, Shield, Building2, Mail, UserCog } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/auth/rbac";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface SysUser {
  id: string; name: string; email: string; role: UserRole; branch: string; status: "active" | "inactive";
}

const USERS: SysUser[] = [
  { id:"u-001", name:"Andi Wijaya", email:"andi@barberx.id", role:"SUPER_ADMIN", branch:"Semua Cabang", status:"active" },
  { id:"u-002", name:"Rina Marlina", email:"rina@barberx.id", role:"BRANCH_MANAGER", branch:"Kemang", status:"active" },
  { id:"u-003", name:"Budi Santoso", email:"budi@barberx.id", role:"BRANCH_MANAGER", branch:"Dago", status:"active" },
  { id:"u-004", name:"Ketut Darma", email:"ketut@barberx.id", role:"AREA_MANAGER", branch:"Bali", status:"active" },
  { id:"u-005", name:"Sari Dewi", email:"sari@barberx.id", role:"CASHIER", branch:"Sudirman", status:"active" },
  { id:"u-006", name:"Rizky Pratama", email:"rizky@barberx.id", role:"BARBER", branch:"Sudirman", status:"active" },
  { id:"u-007", name:"Fajar Nugroho", email:"fajar@barberx.id", role:"BARBER", branch:"Sudirman", status:"active" },
  { id:"u-008", name:"Dimas Saputra", email:"dimas@barberx.id", role:"BARBER", branch:"Kemang", status:"active" },
  { id:"u-009", name:"Agus Setiawan", email:"agus@barberx.id", role:"CASHIER", branch:"Dago", status:"inactive" },
];

const roleColor: Record<UserRole, string> = {
  SUPER_ADMIN: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  AREA_MANAGER: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  BRANCH_MANAGER: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
  CASHIER: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  BARBER: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
};
const roleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  AREA_MANAGER: "Area Manager",
  BRANCH_MANAGER: "Branch Manager",
  CASHIER: "Kasir",
  BARBER: "Barber",
};

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

export function UsersPageClient() {
  const active = USERS.filter((u) => u.status === "active").length;
  const roleCounts = USERS.reduce<Record<string, number>>((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {});

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={up} className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          <UserCog className="h-5 w-5 text-cyan-500" /> Pengguna &amp; Role
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Manajemen pengguna sistem, penugasan role RBAC, dan kontrol akses per cabang.</p>
      </motion.div>

      <motion.div variants={up} className="grid gap-3 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 dark:bg-white/5"><Users className="h-5 w-5 text-slate-400" /></div>
          <div><p className="text-xs text-slate-500">Total Pengguna</p><p className="text-2xl font-bold text-slate-900 dark:text-white">{USERS.length}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15"><Shield className="h-5 w-5 text-emerald-500" /></div>
          <div><p className="text-xs text-slate-500">Aktif</p><p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{active}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/15"><Building2 className="h-5 w-5 text-cyan-500" /></div>
          <div><p className="text-xs text-slate-500">Role Types</p><p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{Object.keys(roleCounts).length}</p></div>
        </CardContent></Card>
      </motion.div>
      <motion.div variants={up}>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3"><CardTitle className="text-base">Daftar Pengguna</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {USERS.map((u) => (
                <div key={u.id} className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 transition-colors hover:bg-white/10">
                  <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-bold text-white", roleColor[u.role].replace("bg-", "bg-"))}>
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-sm font-bold text-slate-900 dark:text-white">{getInitials(u.name)}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{u.name}</p>
                    <p className="flex items-center gap-1 text-[11px] text-slate-500"><Mail className="h-2.5 w-2.5" />{u.email}</p>
                  </div>
                  <Badge variant="glass" className={cn("shrink-0 text-[10px]", roleColor[u.role])}>{roleLabels[u.role]}</Badge>
                  <span className="hidden text-xs text-slate-500 sm:block">{u.branch}</span>
                  <Badge variant={u.status === "active" ? "success" : "glass"} className="shrink-0 text-[10px]">{u.status === "active" ? "Aktif" : "Nonaktif"}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}