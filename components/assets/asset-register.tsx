"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { Search, Package, Plus, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { AssetFormDialog } from "@/components/assets/asset-form-dialog";
import { DEMO_ASSETS, DEMO_CATEGORY_SUMMARIES } from "@/lib/assets/demo";
import { ASSET_CATEGORY_META, ASSET_CONDITION_META } from "@/lib/assets/rules";
import { formatRupiah } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import type { Asset, AssetCategory } from "@/lib/assets/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export function AssetRegister({ onSelectAsset }: { onSelectAsset?: (asset: Asset) => void }) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<AssetCategory | "ALL">("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editAsset, setEditAsset] = useState<Asset | null>(null);
  const [delTarget, setDelTarget] = useState<Asset | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  function openAdd() {
    if (!(isSuperAdmin || hasActionPermission(user.role, "assets_add", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    setEditAsset(null); setFormOpen(true);
  }
  function openEdit(a: Asset) {
    if (!(isSuperAdmin || hasActionPermission(user.role, "assets_edit", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    setEditAsset(a); setFormOpen(true);
  }
  function openDelete(a: Asset) {
    if (!(isSuperAdmin || hasActionPermission(user.role, "assets_delete", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (isSuperAdmin) { setDelTarget(a); return; }
    setPendingAction(() => () => setDelTarget(a)); setPinOpen(true);
  }
  function confirmDelete() { toast("Aset berhasil dihapus/dilepas.", "success"); setDelTarget(null); }

  const assets = DEMO_ASSETS.filter((a) => {
    if (catFilter !== "ALL" && a.category !== catFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return a.assetNumber.toLowerCase().includes(q) || a.name.toLowerCase().includes(q) || a.branchName.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <>
    <motion.div variants={fv} initial="hidden" animate="show" className="space-y-2 sm:space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DEMO_CATEGORY_SUMMARIES.map((cs) => {
          const meta = ASSET_CATEGORY_META[cs.category];
          return <Card key={cs.category} className="glass-card p-3">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="glass" className="px-1.5 py-0 text-[10px]">{meta.label}</Badge>
              <span className="text-xs font-semibold">{cs.count}</span>
            </div>
            <p className="text-[11px] text-slate-500">Nilai: {formatRupiah(cs.totalCurrentValue)}</p>
          </Card>;
        })}
      </div>

      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Package className="h-4 w-4 text-cyan-500" />
            Register Aset
          </CardTitle>
          <Badge variant="glass" className="text-[10px]">{assets.length} aset</Badge>
          <Button variant="glass" size="sm" onClick={openAdd}><Plus className="h-3 w-3" /> Registrasi Aset Baru</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input placeholder="Cari nomor, nama, cabang..." value={search} onChange={(e) => setSearch(e.target.value)} className="glass-input pl-9 text-sm" />
            </div>
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value as AssetCategory | "ALL")} className="glass-input w-36 text-xs">
              <option value="ALL">Semua Kategori</option>
              {(Object.keys(ASSET_CATEGORY_META) as AssetCategory[]).map((c) => <option key={c} value={c}>{ASSET_CATEGORY_META[c].label}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            {assets.map((asset) => {
              const catMeta = ASSET_CATEGORY_META[asset.category];
              const condMeta = ASSET_CONDITION_META[asset.condition];
              const deprPercent = Math.round((asset.accumulatedDepreciation / asset.purchasePrice) * 100);
              return (
                <button key={asset.id} onClick={() => onSelectAsset?.(asset)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/10 dark:hover:bg-white/5">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/20 bg-white/10 text-xs font-bold text-cyan-600 dark:text-cyan-400">
                    {catMeta.label.slice(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-slate-500">{asset.assetNumber}</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{asset.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{asset.branchName}</span>
                      <span>{asset.location}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold tabular-nums text-slate-900 dark:text-white">{formatRupiah(asset.currentValue)}</p>
                    <div className="flex items-center gap-1">
                      <div className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-cyan-400" style={{ width: `${deprPercent}%` }} />
                      </div>
                      <span className="text-[10px] text-slate-500">{deprPercent}%</span>
                    </div>
                  </div>
                  <Badge variant={condMeta.variant as "success" | "cyan" | "warning" | "danger" | "glass"} className="shrink-0 px-1.5 py-0 text-[10px]">{condMeta.label}</Badge>
                  <button onClick={(e) => { e.stopPropagation(); openEdit(asset); }} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-cyan-500/15 hover:text-cyan-500"><Pencil className="h-3 w-3" /></button>
                  <button onClick={(e) => { e.stopPropagation(); openDelete(asset); }} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-red-500/15 hover:text-red-500"><Trash2 className="h-3 w-3" /></button>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
    <AssetFormDialog open={formOpen} onOpenChange={setFormOpen} editAsset={editAsset} />
    <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
      <DialogContent className="max-w-sm"><DialogHeader><DialogTitle className="text-red-600 dark:text-red-400">Hapus / Pelepasan Aset?</DialogTitle></DialogHeader>
        <p className="text-sm text-slate-600 dark:text-slate-400">Yakin ingin menghapus aset <strong>{delTarget?.name}</strong> ({delTarget?.assetNumber})?</p>
        <DialogFooter><DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={confirmDelete}>Hapus Aset</Button></DialogClose></DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="assets_delete" actionLabel="Hapus / Pelepasan Aset" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
    </>
  );
}
