"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { BookOpen, ChevronDown, ChevronRight, Search, ToggleLeft, ToggleRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DEMO_COA } from "@/lib/finance/demo";
import { ACCOUNT_TYPE_META } from "@/lib/finance/rules";
import { formatRupiah } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { AccountType, CoAItem } from "@/lib/finance/types";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

export function CoAPanel() {
  const [search, setSearch] = useState("");
  const [expandedTypes, setExpandedTypes] = useState<Set<AccountType>>(new Set(["ASSET", "REVENUE", "EXPENSE"]));
  const [showInactive, setShowInactive] = useState(false);

  const accounts = DEMO_COA.filter((a) => {
    if (!showInactive && !a.isActive) return false;
    if (search) {
      const q = search.toLowerCase();
      return a.code.toLowerCase().includes(q) || a.name.toLowerCase().includes(q);
    }
    return true;
  });

  const types: AccountType[] = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "COGS", "EXPENSE"];

  function toggleType(type: AccountType) {
    setExpandedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  return (
    <motion.div variants={fadeUp} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-cyan-500" />
            Chart of Accounts
          </CardTitle>
          <button onClick={() => setShowInactive(!showInactive)} className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {showInactive ? <ToggleRight className="h-4 w-4 text-cyan-400" /> : <ToggleLeft className="h-4 w-4" />}
            Nonaktif
          </button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Cari kode atau nama akun..." value={search} onChange={(e) => setSearch(e.target.value)} className="glass-input pl-9 text-sm" />
          </div>

          <div className="space-y-1">
            {types.map((type) => {
              const meta = ACCOUNT_TYPE_META[type];
              const typeAccounts = accounts.filter((a) => a.type === type);
              if (typeAccounts.length === 0) return null;
              const isExpanded = expandedTypes.has(type);
              const totalBalance = typeAccounts.reduce((s, a) => s + a.balance, 0);

              return (
                <div key={type}>
                  <button onClick={() => toggleType(type)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/10 dark:hover:bg-white/5">
                    {isExpanded ? <ChevronDown className="h-3.5 w-3.5 text-slate-400" /> : <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
                    <Badge variant={meta.variant as "success" | "cyan" | "warning" | "danger" | "glass"} className="shrink-0 px-1.5 py-0 text-[10px]">{meta.label}</Badge>
                    <span className="flex-1 text-xs font-medium text-slate-700 dark:text-slate-300">{typeAccounts.length} akun</span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">{formatRupiah(totalBalance)}</span>
                  </button>
                  {isExpanded && (
                    <div className="ml-5 space-y-0.5 border-l border-white/10 pl-3">
                      {typeAccounts.map((account) => (
                        <CoARow key={account.id} account={account} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function CoARow({ account }: { account: CoAItem }) {
  return (
    <div className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-white/5", !account.isActive && "opacity-50")}>
      <span className="w-20 shrink-0 font-mono text-slate-500 dark:text-slate-400">{account.code}</span>
      <span className="flex-1 truncate text-slate-700 dark:text-slate-300">{account.name}</span>
      {account.parentId && <span className="text-[10px] text-slate-400">sub</span>}
      <span className={cn("text-right font-medium tabular-nums", account.balance >= 0 ? "text-slate-900 dark:text-white" : "text-red-500 dark:text-red-400")}>
        {formatRupiah(account.balance)}
      </span>
    </div>
  );
}
