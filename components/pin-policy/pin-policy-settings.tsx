"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck, ShoppingCart, Package, Boxes, Users, Wallet,
  Search, RotateCcw, ChevronDown, Clock, User as UserIcon,
  ClipboardList,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePinPolicy } from "@/lib/pin-policy/hooks";
import {
  SENSITIVE_ACTION_GROUPS, PIN_ROLE_LEVEL_LABELS, PIN_ROLE_LEVELS,
} from "@/lib/pin-policy/types";
import type { PinRoleLevel } from "@/lib/pin-policy/types";
import { useToast } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const up = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };
const GROUP_ICONS: Record<string, typeof ShoppingCart> = { ShoppingCart, Package, Boxes, Users, Wallet, ShieldCheck };

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-white/20 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-40",
        checked ? "border-cyan-400/40 bg-cyan-500/30" : "border-white/15 bg-white/10 dark:bg-black/20")}>
      <span className={cn("pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-lg transition-transform duration-200",
        checked ? "translate-x-6 bg-cyan-400" : "translate-x-1")} />
    </button>
  );
}

function RoleSelect({ value, onChange, disabled }: { value: PinRoleLevel; onChange: (v: PinRoleLevel) => void; disabled?: boolean }) {
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value as PinRoleLevel)} disabled={disabled}
        className={cn("h-8 w-full appearance-none rounded-lg border border-white/20 bg-white/5 pl-3 pr-8 text-xs font-medium text-slate-700 transition-colors dark:text-slate-200",
          disabled ? "opacity-40" : "hover:border-cyan-400/40 focus:border-cyan-400/50 focus:outline-none")}>
        {PIN_ROLE_LEVELS.map((l) => (<option key={l} value={l}>{PIN_ROLE_LEVEL_LABELS[l]}</option>))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function AuditLogTab() {
  const { auditLog } = usePinPolicy();
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    if (!search.trim()) return auditLog;
    const q = search.toLowerCase();
    return auditLog.filter((e) => e.actionLabel.toLowerCase().includes(q) || e.performedBy.toLowerCase().includes(q) || e.authorizedBy.toLowerCase().includes(q));
  }, [auditLog, search]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari log aksi..." className="pl-9 text-xs" /></div>
        <Badge variant="glass" className="text-[10px]">{auditLog.length} entri</Badge>
      </div>
      {filtered.length === 0 ? (
        <Card className="glass-card"><CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <ClipboardList className="mb-2 h-8 w-8 text-slate-400" />
          <p className="text-sm font-medium text-slate-500">Belum ada audit log</p>
          <p className="text-xs text-slate-400">Otorisasi PIN akan tercatat di sini.</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((entry) => (
            <motion.div key={entry.id} variants={up}><Card className="glass-card"><CardContent className="p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{entry.actionLabel}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1"><UserIcon className="h-3 w-3" />
                      Dieksekusi: <span className="font-medium text-slate-700 dark:text-slate-300">{entry.performedBy}</span>
                      <Badge variant="glass" className="text-[9px] px-1.5 py-0">{entry.performedByRole}</Badge></span>
                    <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3" />
                      Diotorisasi: <span className="font-medium text-slate-700 dark:text-slate-300">{entry.authorizedBy}</span>
                      <Badge variant="cyan" className="text-[9px] px-1.5 py-0">{entry.authorizedByRole}</Badge></span>
                  </div>
                  {entry.payloadChanges && (
                    <p className="mt-1 rounded-lg bg-white/5 px-2 py-1 text-[10px] text-slate-400 dark:bg-black/10">{entry.payloadChanges}</p>)}
                </div>
                <div className="flex shrink-0 items-center gap-1 text-[10px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  {new Date(entry.timestamp).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </CardContent></Card></motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function PolicySettingsTab() {
  const { policy, toggleAction, setMinRole, resetPolicy } = usePinPolicy();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [expandedGroup, setExpandedGroup] = useState<string | null>(SENSITIVE_ACTION_GROUPS[0]?.id ?? null);

  const stats = useMemo(() => {
    let active = 0; let total = 0;
    for (const g of SENSITIVE_ACTION_GROUPS) { for (const a of g.actions) { total++; if (policy[a.id]?.enabled) active++; } }
    return { active, total };
  }, [policy]);

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return SENSITIVE_ACTION_GROUPS;
    const q = search.toLowerCase();
    return SENSITIVE_ACTION_GROUPS.map((g) => ({ ...g, actions: g.actions.filter((a) => a.label.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)) })).filter((g) => g.actions.length > 0);
  }, [search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2">
          <ShieldCheck className="h-4 w-4 text-cyan-500" />
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{stats.active}/{stats.total} Aksi Dilindungi PIN</span>
        </div>
        <div className="flex-1" />
        <div className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari aksi..." className="h-8 w-48 pl-9 text-xs" /></div>
        <Button variant="ghost" size="sm" onClick={() => { resetPolicy(); toast("Pengaturan direset ke default.", "info"); }} className="gap-1.5 text-xs">
          <RotateCcw className="h-3.5 w-3.5" /> Reset</Button>
      </div>
      <div className="space-y-3">
        {filteredGroups.map((group) => {
          const Icon = GROUP_ICONS[group.icon] ?? ShieldCheck;
          const isExpanded = expandedGroup === group.id;
          const groupActive = group.actions.filter((a) => policy[a.id]?.enabled).length;
          return (
            <motion.div key={group.id} variants={up}><Card className="glass-card overflow-hidden">
              <button type="button" onClick={() => setExpandedGroup(isExpanded ? null : group.id)}
                className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-white/5">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 dark:bg-white/5">
                  <Icon className="h-4 w-4 text-cyan-500" /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{group.label}</p>
                  <p className="text-[11px] text-slate-500">{groupActive}/{group.actions.length} aktif</p>
                </div>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200", isExpanded && "rotate-180")} />
              </button>
              {isExpanded && (
                <div className="border-t border-white/10 px-4 pb-4 pt-2">
                  <div className="grid gap-2">
                    <div className="hidden sm:grid grid-cols-[1fr_160px_60px] gap-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <span>Aksi</span><span>Min. Role Otorisasi</span><span className="text-center">Aktif</span></div>
                    {group.actions.map((action) => {
                      const entry = policy[action.id] ?? { enabled: false, minRole: "BRANCH_MANAGER" as PinRoleLevel };
                      return (
                        <div key={action.id} className={cn("rounded-xl border p-3 transition-colors sm:grid sm:grid-cols-[1fr_160px_60px] sm:items-center sm:gap-2",
                          entry.enabled ? "border-cyan-400/20 bg-cyan-400/5" : "border-white/10 bg-white/5 dark:bg-black/10")}>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{action.label}</p>
                            <p className="text-[10px] text-slate-500">{action.description}</p>
                          </div>
                          <div className="mt-2 flex items-center gap-3 sm:mt-0"><span className="text-[10px] text-slate-500 sm:hidden">Role:</span><RoleSelect value={entry.minRole} onChange={(r) => setMinRole(action.id, r)} disabled={!entry.enabled} /></div>
                          <div className="mt-2 flex justify-start sm:mt-0 sm:justify-center"><Toggle checked={entry.enabled} onChange={(v) => toggleAction(action.id, v)} /></div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card></motion.div>
          );
        })}
      </div>
    </div>
  );
}

type TabKey = "policy" | "audit";

export function PinPolicySettings() {
  const [activeTab, setActiveTab] = useState<TabKey>("policy");
  const tabs: { key: TabKey; label: string; icon: typeof ShieldCheck }[] = [
    { key: "policy", label: "Kebijakan PIN", icon: ShieldCheck },
    { key: "audit", label: "Audit Log", icon: ClipboardList },
  ];

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-4">
      <motion.div variants={up} className="flex gap-1 rounded-xl border border-white/15 bg-white/5 p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={cn("flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
                activeTab === tab.key ? "border border-cyan-400/30 bg-cyan-400/15 text-cyan-700 dark:text-cyan-300"
                  : "text-slate-500 hover:bg-white/10 hover:text-slate-700 dark:hover:text-slate-300")}>
              <Icon className="h-4 w-4" />{tab.label}
            </button>
          );
        })}
      </motion.div>
      <motion.div variants={up}>
        {activeTab === "policy" && <PolicySettingsTab />}
        {activeTab === "audit" && <AuditLogTab />}
      </motion.div>
    </motion.div>
  );
}
