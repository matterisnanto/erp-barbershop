"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Users, Search, Phone, Plus, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { CustomerFormDialog } from "@/components/crm/customer-form-dialog";
import { DEMO_CUSTOMERS, DEMO_LOYALTY_TRANSACTIONS } from "@/lib/crm/demo";
import { TIER_THRESHOLDS } from "@/lib/crm/rules";
import { formatDate } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";
import type { Customer, CustomerTier } from "@/lib/crm/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export function CustomerPanel() {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [search, setSearch] = useState("");
  const [selectedTier, setSelectedTier] = useState<CustomerTier | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [delTarget, setDelTarget] = useState<Customer | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  function openAdd() {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_add", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    setEditCustomer(null); setFormOpen(true);
  }
  function openEdit(c: Customer) {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_edit", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    setEditCustomer(c); setFormOpen(true);
  }
  function openDelete(c: Customer) {
    if (!(isSuperAdmin || hasActionPermission(user.role, "crm_delete", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    const doDel = () => { setDelTarget(c); };
    if (isSuperAdmin) { doDel(); return; }
    setPendingAction(() => doDel); setPinOpen(true);
  }
  function confirmDelete() { toast("Data pelanggan berhasil dihapus.", "success"); setDelTarget(null); }

  const customers = DEMO_CUSTOMERS.filter((c) => {
    if (!c.isActive) return false;
    if (selectedTier && c.tier !== selectedTier) return false;
    if (search) {
      const q = search.toLowerCase();
      return c.name.toLowerCase().includes(q) || c.phone.includes(q) || (c.email && c.email.toLowerCase().includes(q));
    }
    return true;
  });

  return (
    <>
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-cyan-500" />
            Database Pelanggan
          </CardTitle>
          <Button variant="glass" size="sm" onClick={openAdd}><Plus className="h-3 w-3" /> Tambah Pelanggan</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Cari nama, telepon, atau email..." value={search} onChange={(e) => setSearch(e.target.value)} className="glass-input pl-9 text-sm" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["PLATINUM", "GOLD", "SILVER", "BRONZE"] as CustomerTier[]).map((t) => {
              const meta = TIER_THRESHOLDS[t];
              return (
                <button key={t} onClick={() => setSelectedTier(selectedTier === t ? null : t)} className={cn("rounded-xl px-3 py-1.5 text-xs font-semibold transition-all", selectedTier === t ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30" : "glass-button text-slate-700 dark:text-slate-300")}>
                  {meta.label}
                </button>
              );
            })}
          </div>
          <div className="space-y-1">
            {customers.map((c) => <CustomerRow key={c.id} customer={c} onEdit={openEdit} onDelete={openDelete} />)}
            {customers.length === 0 && <p className="py-6 text-center text-xs text-slate-500">Tidak ada pelanggan ditemukan.</p>}
          </div>
        </CardContent>
      </Card>
    </motion.div>
    <CustomerFormDialog open={formOpen} onOpenChange={setFormOpen} editCustomer={editCustomer} />
    <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
      <DialogContent className="max-w-sm"><DialogHeader><DialogTitle className="text-red-600 dark:text-red-400">Hapus Data Pelanggan?</DialogTitle></DialogHeader>
        <p className="text-sm text-slate-600 dark:text-slate-400">Yakin ingin menghapus data <strong>{delTarget?.name}</strong>?</p>
        <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={confirmDelete}>Hapus</Button></DialogClose></DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="crm_delete" actionLabel="Hapus Data Pelanggan" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
    </>
  );
}

function CustomerRow({ customer, onEdit, onDelete }: { customer: Customer; onEdit?: (c: Customer) => void; onDelete?: (c: Customer) => void }) {
  const [expanded, setExpanded] = useState(false);
  const tierMeta = TIER_THRESHOLDS[customer.tier];
  const txns = DEMO_LOYALTY_TRANSACTIONS.filter((t) => t.customerId === customer.id);
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center gap-3 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 text-xs font-bold text-slate-700 dark:text-white">
          {customer.name.split(" ").map((n) => n[0]).join("")}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{customer.name}</span>
            <Badge variant={tierMeta.color as "success" | "cyan" | "warning" | "glass" | "danger"} className="px-1.5 py-0 text-[10px]">{tierMeta.label}</Badge>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-slate-500">
            <span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" />{customer.phone}</span>
            <span>{customer.totalVisits} kunjungan</span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-sm font-bold tabular-nums text-cyan-600 dark:text-cyan-400">{customer.loyaltyPoints.toLocaleString("id-ID")}</span>
          <span className="block text-[9px] text-slate-500">poin</span>
        </div>
      </div>
      {expanded && (
        <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
          <div className="flex items-center gap-2 mb-2">
            {onEdit && <button onClick={() => onEdit(customer)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 transition-colors"><Pencil className="h-3 w-3" /> Edit</button>}
            {onDelete && <button onClick={() => onDelete(customer)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"><Trash2 className="h-3 w-3" /> Hapus</button>}
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div><span className="text-slate-500">Email: </span><span className="text-slate-700 dark:text-slate-300">{customer.email ?? "-"}</span></div>
            <div><span className="text-slate-500">Cabang: </span><span className="text-slate-700 dark:text-slate-300">{customer.registeredBranchName}</span></div>
            <div><span className="text-slate-500">Terdaftar: </span><span className="text-slate-700 dark:text-slate-300">{formatDate(customer.registeredAt)}</span></div>
            <div><span className="text-slate-500">Terakhir: </span><span className="text-slate-700 dark:text-slate-300">{customer.lastVisitDate ? formatDate(customer.lastVisitDate) : "-"}</span></div>
          </div>
          {customer.notes && <div className="rounded-lg bg-white/5 p-2 text-[11px] text-slate-600 dark:text-slate-400"><span className="font-medium text-slate-500">Catatan: </span>{customer.notes}</div>}
          {txns.length > 0 && (
            <div className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Riwayat Poin</span>
              {txns.map((t) => (
                <div key={t.id} className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-600 dark:text-slate-400">{t.description}</span>
                  <span className={cn("font-semibold tabular-nums", t.points > 0 ? "text-emerald-500" : "text-red-500")}>{t.points > 0 ? "+" : ""}{t.points}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

