"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Users, Search, Phone, Pencil, Trash2, Wallet, Gift, Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { CustomerFormDialog } from "@/components/crm/customer-form-dialog";
import { TopUpDialog } from "@/components/crm/topup-dialog";
import { RedeemPointsDialog } from "@/components/crm/redeem-points-dialog";
import { ServiceHistoryDialog } from "@/components/crm/service-history-dialog";
import { DEMO_CUSTOMERS } from "@/lib/crm/demo";
import { formatDate, formatRupiah } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import type { Customer, CustomerTier } from "@/lib/crm/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };
const T: Record<CustomerTier, { l: string; c: string }> = { PLATINUM: { l: "Platinum", c: "glass" }, GOLD: { l: "Gold", c: "warning" }, SILVER: { l: "Silver", c: "cyan" }, BRONZE: { l: "Bronze", c: "success" } };

export function CustomerPanel({ onOpenAdd: _oa }: { onOpenAdd?: () => void }) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const sa = user.role === "SUPER_ADMIN";
  const [srch, setSrch] = useState("");
  const [flt, setFlt] = useState<CustomerTier | null>(null);
  const [fo, setFo] = useState(false);
  const [ec, setEc] = useState<Customer | null>(null);
  const [dc, setDc] = useState<Customer | null>(null);
  const [po, setPo] = useState(false);
  const [pa, setPa] = useState<(() => void) | null>(null);
  const [tu, setTu] = useState<Customer | null>(null);
  const [rp, setRp] = useState<Customer | null>(null);
  const [sh, setSh] = useState<Customer | null>(null);
  const oe = (c: Customer) => { if (!(sa || hasActionPermission(user.role, "crm_edit", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; } setEc(c); setFo(true); };
  const od = (c: Customer) => { if (!(sa || hasActionPermission(user.role, "crm_delete", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; } if (sa) { setDc(c); return; } setPa(() => () => setDc(c)); setPo(true); };
  const li = DEMO_CUSTOMERS.filter((c) => { if (!c.isActive) return false; if (flt && c.tier !== flt) return false; if (srch) { const q = srch.toLowerCase(); return c.name.toLowerCase().includes(q) || c.phone.includes(q) || !!c.email?.toLowerCase().includes(q); } return true; });
  return (<>
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <Card className="glass-card">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-4">
          <CardTitle className="flex items-center gap-2 text-base"><Users className="h-4 w-4 text-cyan-500" /> Database Pelanggan <Badge variant="cyan" className="text-[10px]">{li.length} terdaftar</Badge></CardTitle>
          <div className="flex gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" /><Input value={srch} onChange={(e) => setSrch(e.target.value)} placeholder="Cari nama, WA..." className="pl-8 w-full sm:w-56" /></div>
            <Select value={flt ?? ""} onChange={(e) => setFlt((e.target.value || null) as CustomerTier | null)} className="w-full sm:w-36"><option value="">Semua Tier</option><option value="PLATINUM">Platinum</option><option value="GOLD">Gold</option><option value="SILVER">Silver</option><option value="BRONZE">Bronze</option></Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="sm:hidden space-y-2.5">
            {li.map((c) => <MobCard key={c.id} c={c} oe={oe} od={od} ot={setTu} orp={setRp} oh={setSh} />)}
            {li.length === 0 && <div className="py-8 text-center text-sm text-slate-400">Tidak ada pelanggan.</div>}
          </div>
          <div className="hidden sm:block w-full overflow-x-auto rounded-xl border border-white/10 bg-white/5">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b border-white/10 text-[10px] uppercase tracking-wide text-slate-500"><th className="p-3 font-medium">Pelanggan</th><th className="p-3 font-medium">Tier</th><th className="p-3 font-medium">Saldo</th><th className="p-3 font-medium">Poin</th><th className="p-3 font-medium">Kunjungan</th><th className="p-3 font-medium">Total Belanja</th><th className="p-3 font-medium text-right">Aksi</th></tr></thead>
              <tbody className="divide-y divide-white/5">
                {li.map((c) => { const t = T[c.tier]; return (<tr key={c.id} className="hover:bg-white/[0.02]">
                  <td className="p-3"><div className="flex items-center gap-2"><div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 text-[9px] font-bold text-slate-700 dark:text-white">{c.name.split(" ").map((n) => n[0]).join("")}</div><div className="min-w-0"><div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{c.name}</div><div className="flex items-center gap-1 text-[10px] text-slate-500"><Phone className="h-2.5 w-2.5" />{c.phone}</div></div></div></td>
                  <td className="p-3"><Badge variant={t.c as "success" | "cyan" | "warning" | "glass"} className="px-1.5 py-0 text-[10px]">{t.l}</Badge></td>
                  <td className="p-3 text-xs font-semibold tabular-nums text-cyan-500">{formatRupiah(c.depositBalance)}</td>
                  <td className="p-3 text-xs font-semibold tabular-nums text-amber-500">{c.loyaltyPoints.toLocaleString("id-ID")}</td>
                  <td className="p-3 text-xs tabular-nums text-slate-600 dark:text-slate-400">{c.totalVisits}x</td>
                  <td className="p-3 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">{formatRupiah(c.totalSpent)}</td>
                  <td className="p-3"><div className="flex items-center justify-end gap-1">
                    <button onClick={() => setTu(c)} className="rounded-lg p-1.5 text-cyan-500 hover:bg-cyan-500/10"><Wallet className="h-3.5 w-3.5" /></button>
                    <button onClick={() => setRp(c)} className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-500/10"><Gift className="h-3.5 w-3.5" /></button>
                    <button onClick={() => setSh(c)} className="rounded-lg p-1.5 text-purple-500 hover:bg-purple-500/10"><Scissors className="h-3.5 w-3.5" /></button>
                    <button onClick={() => oe(c)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-500/10"><Pencil className="h-3.5 w-3.5" /></button>
                    <button onClick={() => od(c)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div></td>
                </tr>); })}
                {li.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-sm text-slate-400">Tidak ada pelanggan.</td></tr>}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
    <CustomerFormDialog open={fo} onOpenChange={(o) => { setFo(o); if (!o) setEc(null); }} editCustomer={ec} />
    <TopUpDialog open={!!tu} onOpenChange={(o) => { if (!o) setTu(null); }} customer={tu} />
    <RedeemPointsDialog open={!!rp} onOpenChange={(o) => { if (!o) setRp(null); }} customer={rp} />
    <ServiceHistoryDialog open={!!sh} onOpenChange={(o) => { if (!o) setSh(null); }} customer={sh} />
    <Dialog open={!!dc} onOpenChange={(o) => { if (!o) setDc(null); }}>
      <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6">
        <DialogHeader><DialogTitle className="text-red-600 dark:text-red-400">Hapus Pelanggan?</DialogTitle></DialogHeader>
        <p className="text-sm text-slate-600 dark:text-slate-400">Yakin hapus &ldquo;{dc?.name}&rdquo;?</p>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <DialogClose asChild><Button variant="destructive" onClick={() => { toast("Pelanggan dihapus.", "success"); setDc(null); }}>Hapus</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={po} onOpenChange={setPo} actionId="crm_delete" actionLabel="Hapus Pelanggan" onAuthorized={() => { pa?.(); setPa(null); }} />
  </>);
}

function MobCard({ c, oe, od, ot, orp, oh }: { c: Customer; oe: (c: Customer) => void; od: (c: Customer) => void; ot: (c: Customer | null) => void; orp: (c: Customer | null) => void; oh: (c: Customer | null) => void }) {
  const t = T[c.tier];
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-2.5">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 text-xs font-bold text-slate-700 dark:text-white">{c.name.split(" ").map((n) => n[0]).join("")}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{c.name}</span>
            <Badge variant={t.c as "success" | "cyan" | "warning" | "glass"} className="px-1.5 py-0 text-[10px] shrink-0">{t.l}</Badge>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-0.5"><Phone className="h-2.5 w-2.5" />{c.phone}</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-white/[0.03] p-1.5"><div className="text-[10px] text-slate-500">Saldo</div><div className="text-xs font-bold tabular-nums text-cyan-500">{formatRupiah(c.depositBalance)}</div></div>
        <div className="rounded-lg bg-white/[0.03] p-1.5"><div className="text-[10px] text-slate-500">Poin</div><div className="text-xs font-bold tabular-nums text-amber-500">{c.loyaltyPoints.toLocaleString("id-ID")}</div></div>
        <div className="rounded-lg bg-white/[0.03] p-1.5"><div className="text-[10px] text-slate-500">Terakhir</div><div className="text-[10px] font-medium text-slate-700 dark:text-slate-300">{c.lastVisitDate ? formatDate(c.lastVisitDate) : "-"}</div></div>
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-500">Belanja: <span className="font-semibold text-slate-700 dark:text-slate-300">{formatRupiah(c.totalSpent)}</span></span>
        <span className="text-slate-500">Kunjungan: <span className="font-semibold text-slate-700 dark:text-slate-300">{c.totalVisits}x</span></span>
      </div>
      <div className="grid grid-cols-5 gap-1">
        <button onClick={() => ot(c)} className="flex flex-col items-center gap-1 rounded-lg border border-cyan-400/20 bg-cyan-500/5 px-1 py-1.5 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10"><Wallet className="h-3.5 w-3.5" /><span className="text-[9px] font-semibold">Top-Up</span></button>
        <button onClick={() => orp(c)} className="flex flex-col items-center gap-1 rounded-lg border border-amber-400/20 bg-amber-500/5 px-1 py-1.5 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"><Gift className="h-3.5 w-3.5" /><span className="text-[9px] font-semibold">Tukar Poin</span></button>
        <button onClick={() => oh(c)} className="flex flex-col items-center gap-1 rounded-lg border border-purple-400/20 bg-purple-500/5 px-1 py-1.5 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10"><Scissors className="h-3.5 w-3.5" /><span className="text-[9px] font-semibold">Riwayat</span></button>
        <button onClick={() => oe(c)} className="flex flex-col items-center gap-1 rounded-lg border border-slate-400/20 bg-slate-500/5 px-1 py-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-500/10"><Pencil className="h-3.5 w-3.5" /><span className="text-[9px] font-semibold">Edit</span></button>
        <button onClick={() => od(c)} className="flex flex-col items-center gap-1 rounded-lg border border-red-400/20 bg-red-500/5 px-1 py-1.5 text-red-600 dark:text-red-400 hover:bg-red-500/10"><Trash2 className="h-3.5 w-3.5" /><span className="text-[9px] font-semibold">Hapus</span></button>
      </div>
    </div>
  );
}