"use client";

import React from "react";
import {
  Pencil, Trash2, UserCog, Mail, Phone, Building2, Clock, KeyRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  branchId: string;
  status: "active" | "inactive";
  pin: string;
  lastLogin: string;
}

interface Props {
  users: UserRecord[];
  roleLabel: (role: string) => string;
  roleColor: Record<string, string>;
  branchName: (id: string) => string;
  initials: (name: string) => string;
  onEdit: (u: UserRecord) => void;
  onDelete: (u: UserRecord) => void;
  onChangeRole: (u: UserRecord) => void;
  onResetPin: (u: UserRecord) => void;
}

export function UserMobileList({
  users, roleLabel, roleColor, branchName, initials,
  onEdit, onDelete, onChangeRole, onResetPin,
}: Props) {
  if (users.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/20 p-8 text-center text-slate-500 text-xs sm:hidden">
        Tidak ada pengguna ditemukan.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 sm:hidden">
      {users.map((u) => (
        <article
          key={u.id}
          className="glass-card space-y-3 rounded-2xl border border-white/20 dark:border-white/10 bg-white/10 dark:bg-black/30 p-3.5 shadow-xl backdrop-blur-md"
        >
          {/* ── Row 1: Name + Avatar + Role Badge ── */}
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-xs font-bold text-white">
              {initials(u.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {u.name}
              </p>
            </div>
            <Badge variant="glass" className={cn("shrink-0 text-[10px] font-medium", roleColor[u.role] ?? "")}>
              {roleLabel(u.role)}
            </Badge>
          </div>

          {/* ── Row 2: Email + Phone + Branch ── */}
          <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <Mail className="h-3 w-3 shrink-0 text-cyan-500" />
              <span className="truncate">{u.email || "—"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Phone className="h-3 w-3 shrink-0 text-emerald-500" />
              <span>{u.phone}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Building2 className="h-3 w-3 shrink-0 text-amber-500" />
              <span>{branchName(u.branchId)}</span>
            </div>
          </div>

          {/* ── Row 3: Status + Last Login ── */}
          <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[10px]">
            <Badge variant={u.status === "active" ? "success" : "warning"} className="text-[10px]">
              {u.status === "active" ? "Aktif" : "Non-Aktif"}
            </Badge>
            <div className="flex items-center gap-1 text-slate-500">
              <Clock className="h-3 w-3 shrink-0" />
              <span>{u.lastLogin || "Belum pernah login"}</span>
            </div>
          </div>

          {/* ── Row 4: Quick Actions ── */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
            <Button variant="outline" size="sm" onClick={() => onEdit(u)} className="h-8 text-[10px] glass-button justify-center">
              <Pencil className="mr-1 h-3 w-3 text-cyan-400" /> Edit Profil
            </Button>
            <Button variant="outline" size="sm" onClick={() => onChangeRole(u)} className="h-8 text-[10px] glass-button justify-center">
              <UserCog className="mr-1 h-3 w-3 text-violet-400" /> Ganti Role
            </Button>
            <Button variant="outline" size="sm" onClick={() => onResetPin(u)} className="h-8 text-[10px] glass-button justify-center">
              <KeyRound className="mr-1 h-3 w-3 text-amber-400" /> Reset PIN
            </Button>
            <Button variant="outline" size="sm" onClick={() => onDelete(u)} className="h-8 text-[10px] glass-button justify-center text-red-500">
              <Trash2 className="mr-1 h-3 w-3" /> Hapus
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}

