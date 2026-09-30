"use client";

import React from "react";
import { Pencil, Trash2, Building2, Mail, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UserRecord } from "./user-mobile-list";

interface Props {
  users: UserRecord[];
  roleLabel: (role: string) => string;
  roleColor: Record<string, string>;
  branchName: (id: string) => string;
  initials: (name: string) => string;
  onEdit: (u: UserRecord) => void;
  onDelete: (u: UserRecord) => void;
}

export function UserDesktopTable({
  users, roleLabel, roleColor, branchName, initials,
  onEdit, onDelete,
}: Props) {
  return (
    <div className="hidden sm:block overflow-x-auto rounded-xl border border-white/15 bg-white/5 dark:bg-black/20">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/10 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <th className="px-4 py-3">Pengguna</th>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3 hidden md:table-cell">Cabang</th>
            <th className="px-4 py-3 hidden lg:table-cell">Email</th>
            <th className="px-4 py-3 hidden lg:table-cell">Terakhir Login</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-white/5 transition-colors">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-[11px] font-bold text-white">
                    {initials(u.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.phone}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3">
                <Badge variant="glass" className={cn("text-[11px] font-medium", roleColor[u.role] ?? "")}>
                  {roleLabel(u.role)}
                </Badge>
              </td>
              <td className="px-4 py-3 hidden md:table-cell">
                <span className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <Building2 className="h-3 w-3" /> {branchName(u.branchId)}
                </span>
              </td>
              <td className="px-4 py-3 hidden lg:table-cell">
                <span className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <Mail className="h-3 w-3" /> <span className="truncate max-w-[160px]">{u.email || "—"}</span>
                </span>
              </td>
              <td className="px-4 py-3 hidden lg:table-cell">
                <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Clock className="h-3 w-3" /> {u.lastLogin || "—"}
                </span>
              </td>
              <td className="px-4 py-3">
                <Badge variant={u.status === "active" ? "success" : "warning"} className="text-[10px]">
                  {u.status === "active" ? "Aktif" : "Nonaktif"}
                </Badge>
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => onEdit(u)} className="h-8 px-2 text-[11px]">
                    <Pencil className="h-3.5 w-3.5" /> <span className="ml-1 hidden xl:inline">Edit</span>
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => onDelete(u)} className="h-8 px-2 text-[11px] text-red-500 hover:text-red-700">
                    <Trash2 className="h-3.5 w-3.5" /> <span className="ml-1 hidden xl:inline">Hapus</span>
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {users.length === 0 && (
        <p className="py-8 text-center text-xs text-slate-500">Tidak ada pengguna ditemukan.</p>
      )}
    </div>
  );
}