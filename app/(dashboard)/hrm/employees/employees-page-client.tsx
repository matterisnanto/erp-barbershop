"use client";

import { motion } from "framer-motion";
import { UserCog, Users, Shield, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/auth/rbac";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface Employee {
  id: string; name: string; role: UserRole; branch: string; specialty: string;
  rating: number; commissionTier: string; isActive: boolean; joinDate: string;
}

const EMPLOYEES: Employee[] = [
  { id:"e-001", name:"Rizky Pratama", role:"BARBER", branch:"Sudirman", specialty:"Fade & Pompadour", rating:4.9, commissionTier:"Tier 3 — 15%", isActive:true, joinDate:"2023-06-15" },
  { id:"e-002", name:"Fajar Nugroho", role:"BARBER", branch:"Sudirman", specialty:"Classic Scissor Cut", rating:4.8, commissionTier:"Tier 2 — 12%", isActive:true, joinDate:"2023-09-01" },
  { id:"e-003", name:"Dimas Saputra", role:"BARBER", branch:"Kemang", specialty:"Textured Crop", rating:4.7, commissionTier:"Tier 2 — 12%", isActive:true, joinDate:"2024-01-10" },
  { id:"e-004", name:"Bayu Anggara", role:"BARBER", branch:"Dago", specialty:"Korean Two-Block", rating:4.9, commissionTier:"Tier 3 — 15%", isActive:false, joinDate:"2023-03-20" },
  { id:"e-005", name:"Agus Setiawan", role:"BARBER", branch:"Seminyak", specialty:"Beard Sculpting", rating:4.8, commissionTier:"Tier 3 — 15%", isActive:true, joinDate:"2023-07-01" },
  { id:"e-006", name:"Sari Dewi", role:"CASHIER", branch:"Sudirman", specialty:"Kasir & POS", rating:4.6, commissionTier:"—", isActive:true, joinDate:"2024-02-15" },
  { id:"e-007", name:"Nina Kartika", role:"CASHIER", branch:"Kemang", specialty:"Kasir & POS", rating:4.5, commissionTier:"—", isActive:true, joinDate:"2024-04-01" },
  { id:"e-008", name:"Andi Wijaya", role:"BRANCH_MANAGER", branch:"Sudirman", specialty:"Operasional", rating:4.8, commissionTier:"—", isActive:true, joinDate:"2022-01-01" },
  { id:"e-009", name:"Rina Marlina", role:"BRANCH_MANAGER", branch:"Kemang", specialty:"Operasional", rating:4.7, commissionTier:"—", isActive:true, joinDate:"2022-06-01" },
  { id:"e-010", name:"Budi Santoso", role:"BRANCH_MANAGER", branch:"Dago", specialty:"Operasional", rating:4.6, commissionTier:"—", isActive:true, joinDate:"2022-09-01" },
];

const roleColor: Record<UserRole, string> = {
  SUPER_ADMIN: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  AREA_MANAGER: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  BRANCH_MANAGER: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
  CASHIER: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  BARBER: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
};
const roleLabel: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin", AREA_MANAGER: "Area Manager", BRANCH_MANAGER: "Branch Manager", CASHIER: "Kasir", BARBER: "Barber",
};

function initials(name: string) { return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(); }
export function EmployeesPageClient() {
  const active = EMPLOYEES.filter((e) => e.isActive).length;
  const barbers = EMPLOYEES.filter((e) => e.role === "BARBER").length;
  const avgRating = (EMPLOYEES.reduce((s, e) => s + e.rating, 0) / EMPLOYEES.length).toFixed(1);
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={up} className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          <UserCog className="h-5 w-5 text-cyan-500" /> Manajemen Karyawan
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Database karyawan, komisi tier, dan penugasan cabang.</p>
      </motion.div>

      <motion.div variants={up} className="grid gap-3 sm:grid-cols-4">
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 dark:bg-white/5"><Users className="h-5 w-5 text-slate-400" /></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Total</p><p className="text-2xl font-bold text-slate-900 dark:text-white">{EMPLOYEES.length}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15"><Shield className="h-5 w-5 text-emerald-500" /></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Aktif</p><p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{active}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-500/15"><UserCog className="h-5 w-5 text-blue-500" /></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Barber</p><p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{barbers}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-500/15"><Star className="h-5 w-5 text-amber-500" /></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Avg Rating</p><p className="text-2xl font-bold text-amber-600 dark:text-amber-400">★ {avgRating}</p></div>
        </CardContent></Card>
      </motion.div>
      <motion.div variants={up}>
        <Card className="glass-card">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="p-4">Karyawan</th><th className="p-4">Role</th><th className="p-4">Cabang</th><th className="p-4">Spesialisasi</th><th className="p-4 text-center">Rating</th><th className="p-4">Komisi</th><th className="p-4 text-center">Status</th>
                </tr></thead>
                <tbody>{EMPLOYEES.map((e) => (
                  <tr key={e.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-4"><div className="flex items-center gap-3">
                      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-bold text-white", roleColor[e.role])}>{initials(e.name)}</span>
                      <div><p className="font-semibold text-slate-900 dark:text-white">{e.name}</p><p className="text-[11px] text-slate-500">{e.joinDate}</p></div>
                    </div></td>
                    <td className="p-4"><Badge variant="glass" className={cn("text-[10px]", roleColor[e.role])}>{roleLabel[e.role]}</Badge></td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{e.branch}</td>
                    <td className="p-4 text-slate-700 dark:text-slate-300">{e.specialty}</td>
                    <td className="p-4 text-center"><span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600 dark:text-amber-400">★ {e.rating}</span></td>
                    <td className="p-4"><Badge variant="glass" className="text-[10px]">{e.commissionTier}</Badge></td>
                    <td className="p-4 text-center"><Badge variant={e.isActive ? "success" : "glass"} className="text-[10px]">{e.isActive ? "Aktif" : "Nonaktif"}</Badge></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}