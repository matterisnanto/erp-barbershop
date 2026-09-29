"use client";

import { useCallback, useEffect, useState } from "react";
import { Scissors, Package, Tag, DollarSign, Percent, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, formatRupiah } from "@/lib/utils";
import type { PosCategory, PosProduct, PosProductType } from "@/lib/pos/types";
import type { CatalogItemInput } from "@/lib/pos/catalog-service";

interface CatalogFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: PosCategory[];
  branches: { id: string; name: string }[];
  product?: PosProduct | null;
  onSubmit: (input: CatalogItemInput, categoryName: string) => void;
}

const TYPE_OPTIONS: { value: PosProductType; label: string; desc: string }[] = [
  { value: "SERVICE", label: "LAYANAN / SERVICE", desc: "Jasa dengan komisi barber" },
  { value: "RETAIL", label: "PRODUK RETAIL", desc: "Barang dengan stok & HPP" },
];

const SKU_PREFIX: Record<string, string> = { SERVICE: "SVC", RETAIL: "RTL", CONSUMABLE: "CSM" };

export function CatalogFormDialog({ open, onOpenChange, categories, branches, product, onSubmit }: CatalogFormDialogProps) {
  const isEdit = !!product;
  const [type, setType] = useState<PosProductType>("SERVICE");
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [retailPrice, setRetailPrice] = useState(0);
  const [costPrice, setCostPrice] = useState(0);
  const [commissionRate, setCommissionRate] = useState(25);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [stockQty, setStockQty] = useState<number | "">("");
  const [isActive, setIsActive] = useState(true);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [skuTouched, setSkuTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (product) {
      setType(product.type === "CONSUMABLE" ? "RETAIL" : product.type);
      setName(product.name); setSku(product.sku); setCategoryId(product.categoryId ?? "");
      setRetailPrice(product.retailPrice); setCostPrice(product.costPrice);
      setCommissionRate(product.commissionRate); setDurationMinutes(product.durationMinutes);
      setStockQty(product.stockQty ?? ""); setIsActive(product.isActive);
      setSelectedBranchIds([]); setSkuTouched(true);
    } else {
      setType("SERVICE"); setName(""); setSku(""); setCategoryId("");
      setRetailPrice(0); setCostPrice(0); setCommissionRate(25); setDurationMinutes(30);
      setStockQty(""); setIsActive(true);
      setSelectedBranchIds(branches.map((b) => b.id)); setSkuTouched(false);
    }
  }, [open, product, branches]);

  useEffect(() => { if (!skuTouched && !isEdit) setSku(`${SKU_PREFIX[type]}-`); }, [type, skuTouched, isEdit]);

  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name ?? "";

  const handleSubmit = useCallback(() => {
    onSubmit({
      sku, name, type, categoryId: categoryId || null,
      costPrice: Number(costPrice) || 0, retailPrice: Number(retailPrice) || 0,
      commissionRate: Number(commissionRate) || 0,
      durationMinutes: type === "SERVICE" ? Number(durationMinutes) || 0 : 0,
      stockQty: type === "SERVICE" ? null : stockQty === "" ? 0 : Number(stockQty),
      isActive, branchIds: selectedBranchIds,
    }, selectedCategoryName);
  }, [sku, name, type, categoryId, costPrice, retailPrice, commissionRate, durationMinutes, stockQty, isActive, selectedBranchIds, selectedCategoryName, onSubmit]);

  const canSubmit = name.trim().length > 0 && sku.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? <Tag className="h-5 w-5 text-cyan-500" /> : <Package className="h-5 w-5 text-cyan-500" />}
            {isEdit ? "Edit Item Katalog" : "Tambah Item Katalog Baru"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-2">
          {/* Type */}
          <div className="space-y-2">
            <Label>Tipe Item</Label>
            <div className="grid grid-cols-2 gap-3">
              {TYPE_OPTIONS.map((opt) => {
                const sel = type === opt.value;
                return (
                  <button key={opt.value} type="button" onClick={() => setType(opt.value)}
                    className={cn("flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all",
                      sel ? "border-cyan-400/60 bg-cyan-400/10" : "border-white/20 bg-white/5 hover:border-white/40 dark:border-white/10")}>
                    {opt.value === "SERVICE"
                      ? <Scissors className={cn("h-5 w-5 shrink-0", sel ? "text-cyan-500" : "text-slate-400")} />
                      : <Package className={cn("h-5 w-5 shrink-0", sel ? "text-cyan-500" : "text-slate-400")} />}
                    <div>
                      <p className="text-sm font-semibold">{opt.label}</p>
                      <p className="text-[10px] text-slate-500">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SKU & Name */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2"><Label>SKU / Barcode</Label>
              <Input value={sku} onChange={(e) => { setSku(e.target.value); setSkuTouched(true); }} placeholder={`${SKU_PREFIX[type]}-001`} /></div>
            <div className="col-span-2 space-y-2"><Label>Nama Item</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)}
                placeholder={type === "SERVICE" ? "Pangkas Rambut Dewasa" : "Pomade Waterbased 80gr"} /></div>
          </div>

          {/* Category */}
          <div className="space-y-2"><Label>Kategori</Label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}
              className="flex h-9 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-1 text-sm backdrop-blur-sm focus:border-cyan-400/50 focus:outline-none dark:border-white/10">
              <option value="">— Pilih Kategori —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {/* Prices */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5" />Harga Jual (Rp)</Label>
              <Input type="number" min={0} value={retailPrice} onChange={(e) => setRetailPrice(Number(e.target.value))} />
              <p className="text-[10px] text-slate-500">{formatRupiah(retailPrice)}</p>
            </div>
            {type === "RETAIL" && (
              <div className="space-y-2">
                <Label>Harga Beli / HPP (Rp)</Label>
                <Input type="number" min={0} value={costPrice} onChange={(e) => setCostPrice(Number(e.target.value))} />
                <p className="text-[10px] text-slate-500">{formatRupiah(costPrice)}</p>
              </div>
            )}
            {type === "SERVICE" && (
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5"><Percent className="h-3.5 w-3.5" />Komisi Barber (%)</Label>
                <Input type="number" min={0} max={100} value={commissionRate} onChange={(e) => setCommissionRate(Number(e.target.value))} />
                <p className="text-[10px] text-slate-500">{formatRupiah(Math.round(retailPrice * commissionRate / 100))} per transaksi</p>
              </div>
            )}
          </div>

          {/* Duration (service) */}
          {type === "SERVICE" && (
            <div className="space-y-2"><Label className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />Durasi (menit)</Label>
              <Input type="number" min={0} step={5} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} /></div>
          )}

          {/* Stock (retail) */}
          {type === "RETAIL" && (
            <div className="space-y-2"><Label>Stok Awal</Label>
              <Input type="number" min={0} value={stockQty}
                onChange={(e) => setStockQty(e.target.value === "" ? "" : Number(e.target.value))} /></div>
          )}

          {/* Branch Assignment */}
          <div className="space-y-2">
            <Label>Penugasan Cabang</Label>
            <div className="flex flex-wrap gap-2">
              {branches.map((branch) => {
                const sel = selectedBranchIds.includes(branch.id);
                return (
                  <button key={branch.id} type="button" onClick={() => {
                    setSelectedBranchIds((p) => sel ? p.filter((id) => id !== branch.id) : [...p, branch.id]);
                  }} className={cn("flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-all",
                    sel ? "border-cyan-400/60 bg-cyan-400/10 text-cyan-700 dark:text-cyan-300" : "border-white/20 bg-white/5 text-slate-600 hover:border-white/40 dark:text-slate-400")}>
                    {sel ? "✓" : "○"} {branch.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <Label>Status</Label>
            <div className="flex gap-3">
              <button type="button" onClick={() => setIsActive(true)}
                className={cn("flex items-center gap-2 rounded-lg border px-4 py-2 text-sm transition-all",
                  isActive ? "border-emerald-400/60 bg-emerald-400/10 font-semibold text-emerald-700 dark:text-emerald-300" : "border-white/20 bg-white/5 text-slate-600 hover:border-white/40 dark:text-slate-400")}>
                <span className={cn("h-2 w-2 rounded-full", isActive ? "bg-emerald-500" : "bg-slate-400")} /> Aktif
              </button>
              <button type="button" onClick={() => setIsActive(false)}
                className={cn("flex items-center gap-2 rounded-lg border px-4 py-2 text-sm transition-all",
                  !isActive ? "border-red-400/60 bg-red-400/10 font-semibold text-red-700 dark:text-red-300" : "border-white/20 bg-white/5 text-slate-600 hover:border-white/40 dark:text-slate-400")}>
                <span className={cn("h-2 w-2 rounded-full", !isActive ? "bg-red-500" : "bg-slate-400")} /> Nonaktif
              </button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSubmit} disabled={!canSubmit}>
            {isEdit ? "Simpan Perubahan" : "Tambah ke Katalog"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}