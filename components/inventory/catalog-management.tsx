"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Tags, Plus, Pencil, Trash2, Scissors, Package, Search, AlertTriangle, ToggleLeft, ToggleRight, FolderOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import { cn, formatRupiah } from "@/lib/utils";
import type { PosCategory, PosProduct } from "@/lib/pos/types";
import type { CatalogItemInput } from "@/lib/pos/catalog-service";
import { listCategories, addCategory, updateCategory, deleteCategory, listAllProducts, addCatalogItem, updateCatalogItem, deleteCatalogItem, toggleCatalogItemActive } from "@/lib/pos/catalog-service";
import { CatalogFormDialog } from "./catalog-form-dialog";

const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };
type Tab = "categories" | "items";

export function CatalogManagement() {
  const { user, branches, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const canManage = hasActionPermission(user.role, "inventory_edit", actionPermissionMatrix);
  const [tab, setTab] = useState<Tab>("items");
  const [categories, setCategories] = useState<PosCategory[]>([]);
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [search, setSearch] = useState("");
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [editCat, setEditCat] = useState<PosCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [delTarget, setDelTarget] = useState<{ type: "category"; item: PosCategory } | { type: "item"; item: PosProduct } | null>(null);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<PosProduct | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinAction, setPinAction] = useState<"add" | "edit" | "delete">("add");
  const [pendingFn, setPendingFn] = useState<(() => void) | null>(null);

  const refresh = useCallback(async () => {
    const [c, p] = await Promise.all([listCategories(), listAllProducts()]);
    setCategories(c); setProducts(p);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const requirePin = useCallback((action: "add" | "edit" | "delete", fn: () => void) => {
    setPinAction(action); setPendingFn(() => fn); setPinOpen(true);
  }, []);

  // Category handlers
  const openAddCategory = useCallback(() => {
    if (!canManage) { toast("Akses ditolak", "error"); return; }
    requirePin("add", () => { setEditCat(null); setCatName(""); setCatDialogOpen(true); });
  }, [canManage, requirePin, toast]);

  const openEditCategory = useCallback((cat: PosCategory) => {
    if (!canManage) { toast("Akses ditolak", "error"); return; }
    requirePin("edit", () => { setEditCat(cat); setCatName(cat.name); setCatDialogOpen(true); });
  }, [canManage, requirePin, toast]);

  const handleSaveCategory = useCallback(async () => {
    if (!catName.trim()) return;
    if (editCat) { await updateCategory(editCat.id, catName); toast("Kategori diperbarui"); }
    else { await addCategory(catName); toast("Kategori ditambahkan"); }
    setCatDialogOpen(false); refresh();
  }, [catName, editCat, toast, refresh]);

  const handleDeleteCategory = useCallback(async () => {
    if (!delTarget || delTarget.type !== "category") return;
    await deleteCategory(delTarget.item.id);
    toast("Kategori dihapus"); setDelTarget(null); refresh();
  }, [delTarget, toast, refresh]);

  // Item handlers
  const openAddItem = useCallback(() => {
    if (!canManage) { toast("Akses ditolak", "error"); return; }
    requirePin("add", () => { setEditItem(null); setItemDialogOpen(true); });
  }, [canManage, requirePin, toast]);

  const openEditItem = useCallback((item: PosProduct) => {
    if (!canManage) { toast("Akses ditolak", "error"); return; }
    requirePin("edit", () => { setEditItem(item); setItemDialogOpen(true); });
  }, [canManage, requirePin, toast]);

  const handleSaveItem = useCallback(async (input: CatalogItemInput, categoryName: string) => {
    if (editItem) { await updateCatalogItem(editItem.id, input, categoryName); toast("Item diperbarui"); }
    else { await addCatalogItem(input, categoryName); toast("Item ditambahkan"); }
    setItemDialogOpen(false); refresh();
  }, [editItem, toast, refresh]);

  const handleDeleteItem = useCallback(async () => {
    if (!delTarget || delTarget.type !== "item") return;
    await deleteCatalogItem(delTarget.item.id);
    toast("Item dihapus"); setDelTarget(null); refresh();
  }, [delTarget, toast, refresh]);

  const handleToggleActive = useCallback(async (item: PosProduct) => {
    await toggleCatalogItemActive(item.id, !item.isActive); refresh();
  }, [refresh]);

  const filteredProducts = products.filter((p) => {
    const q = search.toLowerCase();
    return q.length === 0 || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
  });

  const filteredCategories = categories.filter((c) => {
    const q = search.toLowerCase();
    return q.length === 0 || c.name.toLowerCase().includes(q);
  });

  return (
    <motion.div variants={up} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      {/* Tabs */}
      <div className="flex gap-2">
        <button type="button" onClick={() => setTab("items")}
          className={cn("rounded-xl px-4 py-2 text-sm font-medium transition-all border",
            tab === "items" ? "bg-cyan-400/10 border-cyan-400/40 text-cyan-700 dark:text-cyan-300" : "border-white/20 bg-white/5 text-slate-600 dark:text-slate-400")}>
          <Package className="inline h-4 w-4 mr-1.5" />Item Katalog ({products.length})
        </button>
        <button type="button" onClick={() => setTab("categories")}
          className={cn("rounded-xl px-4 py-2 text-sm font-medium transition-all border",
            tab === "categories" ? "bg-cyan-400/10 border-cyan-400/40 text-cyan-700 dark:text-cyan-300" : "border-white/20 bg-white/5 text-slate-600 dark:text-slate-400")}>
          <Tags className="inline h-4 w-4 mr-1.5" />Kategori ({categories.length})
        </button>
      </div>

      {/* Search + Add */}
      <motion.div variants={up} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === "items" ? "Cari item katalog..." : "Cari kategori..."} className="pl-9" />
        </div>
        <Button variant="primary" onClick={tab === "items" ? openAddItem : openAddCategory}>
          <Plus className="h-4 w-4 mr-1" />
          {tab === "items" ? "Tambah Item Katalog Baru" : "Tambah Kategori Baru"}
        </Button>
      </motion.div>

      {/* ── ITEMS TABLE ── */}
      {tab === "items" && (
        <motion.div variants={up}>
          <div className="overflow-hidden rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/15 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Tipe</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-right">Harga Jual</th>
                    <th className="px-4 py-3 text-right">HPP</th>
                    <th className="px-4 py-3 text-right">Komisi</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                      <FolderOpen className="mx-auto mb-2 h-8 w-8 opacity-40" />
                      Belum ada item katalog.
                    </td></tr>
                  )}
                  {filteredProducts.map((item) => (
                    <tr key={item.id} className="border-b border-white/10 transition-colors hover:bg-white/5">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-white">{item.name}</p>
                        <p className="text-[10px] text-slate-500">{item.sku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={item.type === "SERVICE" ? "cyan" : "glass"} className="text-[10px]">
                          {item.type === "SERVICE" ? <Scissors className="mr-1 h-3 w-3" /> : <Package className="mr-1 h-3 w-3" />}
                          {item.type === "SERVICE" ? "Layanan" : "Retail"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.categoryName || "—"}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(item.retailPrice)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{item.type === "RETAIL" ? formatRupiah(item.costPrice) : "—"}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{item.commissionRate}%</td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => handleToggleActive(item)} className="inline-flex items-center gap-1 text-xs">
                          {item.isActive ? <ToggleRight className="h-5 w-5 text-emerald-500" /> : <ToggleLeft className="h-5 w-5 text-slate-400" />}
                          <span className={item.isActive ? "text-emerald-600" : "text-slate-500"}>{item.isActive ? "Aktif" : "Nonaktif"}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => openEditItem(item)}><Pencil className="h-3 w-3" /></Button>
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-red-500 hover:text-red-700" onClick={() => setDelTarget({ type: "item", item })}><Trash2 className="h-3 w-3" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {/* ── CATEGORIES GRID ── */}
      {tab === "categories" && (
        <motion.div variants={up} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-white/25 py-12 text-center">
              <FolderOpen className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              <p className="text-sm text-slate-500">Belum ada kategori.</p>
            </div>
          )}
          {filteredCategories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            return (
              <div key={cat.id} className="glass-card flex items-center justify-between p-4 transition-all hover:-translate-y-0.5 hover:bg-white/20 dark:hover:bg-white/5">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{cat.name}</p>
                  <p className="text-[11px] text-slate-500">{count} item</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => openEditCategory(cat)}><Pencil className="h-3 w-3" /></Button>
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-red-500 hover:text-red-700" onClick={() => setDelTarget({ type: "category", item: cat })}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </div>
            );
          })}
        </motion.div>
      )}

      {/* Category Form Dialog */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Tags className="h-5 w-5 text-cyan-500" />{editCat ? "Edit Kategori" : "Tambah Kategori Baru"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Nama Kategori</Label>
              <Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Haircut, Shaving & Beard, Retail Goods..." />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <Button variant="primary" onClick={handleSaveCategory} disabled={!catName.trim()}>{editCat ? "Simpan" : "Tambah Kategori"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" /> Hapus {delTarget?.type === "category" ? "Kategori" : "Item"}?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Anda yakin ingin menghapus &ldquo;{delTarget?.item.name}&rdquo;?
            {delTarget?.type === "category" && " Item terkait akan dilepaskan dari kategori ini."}
          </p>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <DialogClose asChild>
              <Button variant="destructive" onClick={delTarget?.type === "category" ? handleDeleteCategory : handleDeleteItem}>Hapus</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Catalog Item Form */}
      <CatalogFormDialog open={itemDialogOpen} onOpenChange={setItemDialogOpen} categories={categories}
        branches={branches.map((b) => ({ id: b.id, name: b.name }))} product={editItem} onSubmit={handleSaveItem} />

      {/* PIN Modal */}
      <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId={`catalog_${pinAction}`}
        actionLabel={pinAction === "add" ? "Tambah Item Katalog" : pinAction === "edit" ? "Edit Item Katalog" : "Hapus Item Katalog"}
        onAuthorized={() => { pendingFn?.(); setPendingFn(null); }} />
    </motion.div>
  );
}
