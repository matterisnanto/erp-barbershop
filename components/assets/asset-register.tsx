"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Search,
  Package,
  Pencil,
  Trash2,
  Eye,
  TrendingDown,
  Building2,
  Calendar,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { AssetFormDialog } from "@/components/assets/asset-form-dialog";
import { DEMO_ASSETS } from "@/lib/assets/demo";
import { ASSET_CATEGORY_META, ASSET_CONDITION_META } from "@/lib/assets/rules";
import { formatRupiah, formatDate } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import type { Asset, AssetCategory } from "@/lib/assets/types";

const fv: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const BRANCH_OPTIONS = [
  { id: "ALL", name: "Semua Cabang" },
  { id: "br-sudirman", name: "BarberX Flagship Sudirman" },
  { id: "br-kemang", name: "BarberX Kemang Village" },
  { id: "br-dago", name: "BarberX Dago Heritage" },
  { id: "br-seminyak", name: "BarberX Seminyak Beach" },
];

export function AssetRegister({
  onSelectAsset: _onSelectAsset,
  onOpenDepreciation,
}: {
  onSelectAsset?: (asset: Asset) => void;
  onOpenDepreciation?: (asset: Asset) => void;
}) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<AssetCategory | "ALL">("ALL");
  const [branchFilter, setBranchFilter] = useState("ALL");
  
  const [formOpen, setFormOpen] = useState(false);
  const [editAsset, setEditAsset] = useState<Asset | null>(null);
  const [delTarget, setDelTarget] = useState<Asset | null>(null);
  const [detailTarget, setDetailTarget] = useState<Asset | null>(null);
  
  const [pinOpen, setPinOpen] = useState(false);
  const [pinAction, setPinAction] = useState<string>("assets_delete");
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  function openEdit(a: Asset) {
    if (!(isSuperAdmin || hasActionPermission(user.role, "assets_edit", actionPermissionMatrix))) {
      toast("Tidak memiliki izin edit aset.", "error");
      return;
    }
    setEditAsset(a);
    setFormOpen(true);
  }

  function openDelete(a: Asset) {
    if (!(isSuperAdmin || hasActionPermission(user.role, "assets_delete", actionPermissionMatrix))) {
      toast("Tidak memiliki izin pelepasan/hapus aset.", "error");
      return;
    }
    if (isSuperAdmin) {
      setDelTarget(a);
      return;
    }
    setPinAction("assets_delete");
    setPendingAction(() => () => setDelTarget(a));
    setPinOpen(true);
  }

  function confirmDelete() {
    toast(`Aset "${delTarget?.name}" (${delTarget?.assetNumber}) berhasil dilepas/dihapus.`, "success");
    setDelTarget(null);
  }

  const assets = DEMO_ASSETS.filter((a) => {
    if (catFilter !== "ALL" && a.category !== catFilter) return false;
    if (branchFilter !== "ALL" && a.branchId !== branchFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.assetNumber.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.branchName.toLowerCase().includes(q) ||
        (a.location && a.location.toLowerCase().includes(q))
      );
    }
    return true;
  });
  return (
    <>
      <motion.div variants={fv} initial="hidden" animate="show" className="space-y-3 sm:space-y-4">
        {/* Search Bar & Dropdown Filter Kategori & Cabang (1 Kolom Penuh di HP) */}
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, kode AST-..., atau lokasi..."
              className="pl-9 h-9 text-xs w-full"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as AssetCategory | "ALL")}
              className="h-9 text-xs w-full sm:w-44"
            >
              <option value="ALL">Semua Kategori</option>
              {(Object.keys(ASSET_CATEGORY_META) as AssetCategory[]).map((c) => (
                <option key={c} value={c}>
                  {ASSET_CATEGORY_META[c].label}
                </option>
              ))}
            </Select>

            <Select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="h-9 text-xs w-full sm:w-48"
            >
              {BRANCH_OPTIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* ── Tampilan Mobile: Stacked Asset Cards (sm:hidden) ── */}
        <div className="flex flex-col gap-2.5 sm:hidden">
          {assets.length === 0 ? (
            <Card className="glass-card p-6 text-center text-xs text-slate-400">
              Tidak ada aset ditemukan sesuai kriteria pencarian/filter.
            </Card>
          ) : (
            assets.map((asset) => {
              const catMeta = ASSET_CATEGORY_META[asset.category];
              const condMeta = ASSET_CONDITION_META[asset.condition];
              const deprPercent = Math.min(100, Math.round((asset.accumulatedDepreciation / asset.purchasePrice) * 100));

              return (
                <Card
                  key={asset.id}
                  className="glass-card p-3 space-y-2.5 hover:border-cyan-400/30 transition-all"
                >
                  {/* Baris Atas: Kode, Nama, Badge Condition */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[11px] font-bold text-slate-400 dark:text-slate-400 bg-white/5 border border-white/10 px-1.5 py-0.2 rounded-md">
                          {asset.assetNumber}
                        </span>
                        <Badge variant="cyan" className="text-[10px] px-1.5 py-0">
                          {catMeta.label}
                        </Badge>
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                        {asset.name}
                      </p>
                    </div>

                    <Badge
                      variant={condMeta.variant as "success" | "cyan" | "warning" | "danger" | "glass"}
                      className="shrink-0 px-2 py-0.5 text-[10px] font-bold"
                    >
                      {condMeta.label}
                    </Badge>
                  </div>

                  {/* Baris Tengah: Cabang, Tanggal Beli, Metode Depresiasi */}
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2 space-y-1 text-[11px] text-slate-400">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Building2 className="h-3 w-3 text-cyan-400" />
                        {asset.branchName}
                      </span>
                      {asset.location && <span className="text-[10px] text-slate-500">({asset.location})</span>}
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="flex items-center gap-1 text-slate-400">
                        <Calendar className="h-3 w-3 text-slate-400" />
                        Tgl Beli: {formatDate(asset.purchaseDate)}
                      </span>
                      <span className="text-slate-400 italic">Metode: Garis Lurus</span>
                    </div>
                  </div>
                  {/* Baris Bawah: Harga Perolehan & Nilai Buku */}
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-white/5 border border-white/10 p-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Harga Beli:</span>
                      <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                        {formatRupiah(asset.purchasePrice)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">Nilai Buku Saat Ini:</span>
                      <span className="font-bold text-cyan-600 dark:text-cyan-400 tabular-nums text-xs sm:text-sm">
                        {formatRupiah(asset.currentValue)}
                      </span>
                    </div>
                  </div>

                  {/* Progress Penyusutan */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Akumulasi Depresiasi</span>
                      <span className="font-mono text-amber-400 font-medium">
                        {formatRupiah(asset.accumulatedDepreciation)} ({deprPercent}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-400"
                        style={{ width: `${deprPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Aksi Cepat (4 Tombol) */}
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDetailTarget(asset)}
                      className="h-8 text-[11px] px-1 flex items-center justify-center gap-1 border border-white/10 bg-white/5"
                    >
                      <Eye className="h-3 w-3 text-cyan-400" />
                      Detail
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(asset)}
                      className="h-8 text-[11px] px-1 flex items-center justify-center gap-1 border border-white/10 bg-white/5"
                    >
                      <Pencil className="h-3 w-3 text-amber-400" />
                      Edit
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onOpenDepreciation?.(asset)}
                      className="h-8 text-[11px] px-1 flex items-center justify-center gap-1 border border-white/10 bg-white/5"
                    >
                      <TrendingDown className="h-3 w-3 text-emerald-400" />
                      Jadwal
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openDelete(asset)}
                      className="h-8 text-[11px] px-1 flex items-center justify-center gap-1 border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3 w-3" />
                      Lepas
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
        {/* ── Tampilan Desktop: Full Table (hidden sm:block) ── */}
        <div className="hidden sm:block w-full overflow-x-auto rounded-xl border border-white/10 bg-white/5">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-slate-400 font-semibold">
                <th className="py-3 px-3">Kode & Nama Aset</th>
                <th className="py-3 px-3">Kategori</th>
                <th className="py-3 px-3">Cabang & Lokasi</th>
                <th className="py-3 px-3">Tgl Perolehan</th>
                <th className="py-3 px-3 text-right">Harga Beli</th>
                <th className="py-3 px-3 text-right">Nilai Buku</th>
                <th className="py-3 px-3 text-center">Kondisi</th>
                <th className="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {assets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                    Tidak ada data aset ditemukan.
                  </td>
                </tr>
              ) : (
                assets.map((asset) => {
                  const catMeta = ASSET_CATEGORY_META[asset.category];
                  const condMeta = ASSET_CONDITION_META[asset.condition];
                  return (
                    <tr key={asset.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-2.5 px-3">
                        <p className="font-mono text-[10px] text-slate-400">{asset.assetNumber}</p>
                        <p className="font-bold text-slate-900 dark:text-white">{asset.name}</p>
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant="cyan" className="text-[10px]">
                          {catMeta.label}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="text-slate-200 font-medium">{asset.branchName}</p>
                        <p className="text-[10px] text-slate-400">{asset.location || "-"}</p>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">{formatDate(asset.purchaseDate)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-300 font-medium">
                        {formatRupiah(asset.purchasePrice)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-bold text-cyan-400">
                        {formatRupiah(asset.currentValue)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <Badge
                          variant={condMeta.variant as "success" | "cyan" | "warning" | "danger" | "glass"}
                          className="text-[10px]"
                        >
                          {condMeta.label}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setDetailTarget(asset)}
                            title="Detail Aset"
                            className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-cyan-400"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => openEdit(asset)}
                            title="Edit Aset"
                            className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-cyan-500/15 hover:text-cyan-400"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => openDelete(asset)}
                            title="Pelepasan/Hapus Aset"
                            className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-red-500/15 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
      {/* Modal Detail Aset */}
      <Dialog open={!!detailTarget} onOpenChange={(o) => { if (!o) setDetailTarget(null); }}>
        <DialogContent className="w-[92vw] max-w-lg rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Package className="h-5 w-5 text-cyan-400" /> Detail Rincian Aset
            </DialogTitle>
          </DialogHeader>

          {detailTarget && (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-400">{detailTarget.assetNumber}</span>
                  <Badge
                    variant={ASSET_CONDITION_META[detailTarget.condition].variant as "success" | "cyan" | "warning" | "danger" | "glass"}
                    className="text-[10px]"
                  >
                    {ASSET_CONDITION_META[detailTarget.condition].label}
                  </Badge>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{detailTarget.name}</h3>
                {detailTarget.description && <p className="text-slate-400 text-xs">{detailTarget.description}</p>}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                  <span className="text-[10px] text-slate-400 block">Kategori</span>
                  <span className="font-bold text-slate-200">{ASSET_CATEGORY_META[detailTarget.category].label}</span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                  <span className="text-[10px] text-slate-400 block">Cabang</span>
                  <span className="font-bold text-slate-200">{detailTarget.branchName}</span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                  <span className="text-[10px] text-slate-400 block">Tgl Perolehan</span>
                  <span className="font-semibold text-slate-200">{formatDate(detailTarget.purchaseDate)}</span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                  <span className="text-[10px] text-slate-400 block">Masa Manfaat</span>
                  <span className="font-semibold text-slate-200">{detailTarget.usefulLifeMonths} bulan</span>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-2">
                <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                  <span className="text-slate-400">Harga Perolehan (Awal):</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">{formatRupiah(detailTarget.purchasePrice)}</span>
                </div>
                <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                  <span className="text-slate-400">Akumulasi Depresiasi:</span>
                  <span className="font-semibold text-amber-400 tabular-nums">-{formatRupiah(detailTarget.accumulatedDepreciation)}</span>
                </div>
                <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                  <span className="text-slate-400">Depresiasi Garis Lurus/Bln:</span>
                  <span className="font-semibold text-slate-300 tabular-nums">{formatRupiah(detailTarget.monthlyDepreciation)}</span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="font-bold text-slate-900 dark:text-white">Nilai Buku (Book Value):</span>
                  <span className="font-bold text-cyan-400 text-sm tabular-nums">{formatRupiah(detailTarget.currentValue)}</span>
                </div>
              </div>

              {detailTarget.serialNumber && (
                <p className="text-[11px] text-slate-400 font-mono">
                  Serial Number: <span className="text-slate-200">{detailTarget.serialNumber}</span>
                </p>
              )}
            </div>
          )}

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
            <DialogClose asChild>
              <Button variant="ghost" className="w-full text-xs">
                Tutup
              </Button>
            </DialogClose>
            <Button
              variant="primary"
              onClick={() => {
                if (detailTarget) {
                  const target = detailTarget;
                  setDetailTarget(null);
                  openEdit(target);
                }
              }}
              className="w-full sm:w-auto text-xs"
            >
              Edit Aset Ini
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Modal Hapus / Pelepasan Aset */}
      <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
        <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" /> Hapus / Pelepasan Aset (Disposal)?
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Anda yakin ingin melakukan pelepasan/penghapusan aset{" "}
            <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</span> (
            <span className="font-mono">{delTarget?.assetNumber}</span>)? Tindakan ini akan menghentikan pencatatan depresiasi.
          </p>
          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <DialogClose asChild>
              <Button variant="ghost" className="w-full sm:w-auto text-xs">
                Batal
              </Button>
            </DialogClose>
            <Button variant="destructive" onClick={confirmDelete} className="w-full sm:w-auto text-xs font-bold">
              Konfirmasi Disposal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Form Registrasi / Edit Aset */}
      <AssetFormDialog open={formOpen} onOpenChange={setFormOpen} editAsset={editAsset} />

      {/* Supervisor PIN Modal */}
      <SupervisorPinModal
        open={pinOpen}
        onOpenChange={setPinOpen}
        actionId={pinAction}
        actionLabel="Otorisasi PIN Supervisor Aset"
        onAuthorized={() => {
          pendingAction?.();
          setPendingAction(null);
        }}
      />
    </>
  );
}
