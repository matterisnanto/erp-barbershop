"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { ChevronDown, ChevronRight, CheckCircle2, AlertCircle, FileText, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ManualJournalForm } from "@/components/finance/manual-journal-form";
import { DEMO_JOURNAL_ENTRIES } from "@/lib/finance/demo";
import { JOURNAL_SOURCE_META } from "@/lib/finance/rules";
import { formatRupiah, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

export function JournalPanel() {
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const entries = DEMO_JOURNAL_ENTRIES.filter((e) => {
    if (sourceFilter !== "ALL" && e.source !== sourceFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return e.entryNumber.toLowerCase().includes(q) || e.description.toLowerCase().includes(q) || (e.reference ?? "").toLowerCase().includes(q);
    }
    return true;
  });

  const sourceOptions = ["ALL", "POS_SALE", "PURCHASE_ORDER", "PURCHASE_RETURN", "PAYROLL", "ASSET_PURCHASE", "ASSET_DEPRECIATION", "MANUAL"] as const;

  return (
    <>
    <motion.div variants={fadeUp} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4 text-cyan-500" />
            Jurnal Umum
          </CardTitle>
          <Badge variant="glass" className="text-[10px]">{entries.length} entri</Badge>
          <Button variant="glass" size="sm" onClick={() => setFormOpen(true)}><Plus className="h-3 w-3" /> Buat Jurnal Manual</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input placeholder="Cari nomor, deskripsi, referensi..." value={search} onChange={(e) => setSearch(e.target.value)} className="glass-input text-sm" />
            </div>
            <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="glass-input w-40 text-xs">
              {sourceOptions.map((s) => (
                <option key={s} value={s}>{s === "ALL" ? "Semua Sumber" : JOURNAL_SOURCE_META[s]?.label ?? s}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            {entries.map((entry) => {
              const isExpanded = expandedId === entry.id;
              const sourceMeta = JOURNAL_SOURCE_META[entry.source];

              return (
                <div key={entry.id} className="rounded-xl border border-white/10 dark:border-white/5">
                  <button onClick={() => setExpandedId(isExpanded ? null : entry.id)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-white/5">
                    {isExpanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                    {entry.isBalanced ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> : <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />}
                    <span className="shrink-0 font-mono text-xs text-slate-500">{entry.entryNumber}</span>
                    <span className="flex-1 truncate text-xs text-slate-700 dark:text-slate-300">{entry.description}</span>
                    <Badge variant="glass" className="shrink-0 px-1.5 py-0 text-[10px]">{sourceMeta?.label}</Badge>
                    <span className="shrink-0 text-right text-xs font-semibold tabular-nums text-slate-900 dark:text-white">{formatRupiah(entry.totalDebit)}</span>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-white/10 px-3 pb-3 pt-2">
                      <div className="mb-2 flex flex-wrap gap-3 text-[10px] text-slate-500">
                        <span>Tanggal: {formatDate(entry.date)}</span>
                        <span>Referensi: {entry.reference ?? "-"}</span>
                        <span>Dibuat: {entry.createdBy}</span>
                        <Badge variant={entry.isBalanced ? "success" : "danger"} className="px-1.5 py-0">{entry.isBalanced ? "Seimbang" : "Tidak Seimbang"}</Badge>
                      </div>
                      <div className="space-y-0.5">
                        {entry.lines.map((line) => (
                          <div key={line.id} className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1 text-[11px]">
                            <span className="w-16 shrink-0 font-mono text-slate-500">{line.accountCode}</span>
                            <span className="flex-1 truncate text-slate-700 dark:text-slate-300">{line.accountName}</span>
                            <span className={cn("w-24 text-right font-medium tabular-nums", line.debit > 0 ? "text-cyan-600 dark:text-cyan-400" : "text-transparent")}>{line.debit > 0 ? formatRupiah(line.debit) : ""}</span>
                            <span className={cn("w-24 text-right font-medium tabular-nums", line.credit > 0 ? "text-amber-600 dark:text-amber-400" : "text-transparent")}>{line.credit > 0 ? formatRupiah(line.credit) : ""}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
    <ManualJournalForm open={formOpen} onOpenChange={setFormOpen} />
    </>
  );
}
