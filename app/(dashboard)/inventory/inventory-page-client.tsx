"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Boxes, AlertTriangle, Package, ShoppingCart, Plus, Pencil, Trash2,
  Search, PackagePlus, Edit3, ClipboardList, Tags,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { StockOpnameForm } from "@/components/inventory/stock-opname-form";
import { CatalogManagement } from "@/components/inventory/catalog-management";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const up = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

interface InvItem {
  id: string;
  sku: string; name: string; category: "RETAIL" | "CONSUMABLE";
  branch: string; stock: number; minStock: number; unit: string;
  buyPrice: number; price: number; isActive: boolean;
}

const INITIAL_ITEMS: InvItem[] = [
  { id:"i-001", sku:"PMD-001", name:"Pomade Matte 80gr", category:"RETAIL", branch:"Sudirman", stock:48, minStock:12, unit:"pcs", buyPrice:35000, price:75000, isActive:true },
  { id:"i-002", sku:"PMD-002", name:"Pomade Classic 100gr", category:"RETAIL", branch:"Kemang", stock:8, minStock:12, unit:"pcs", buyPrice:40000, price:85000, isActive:true },
  { id:"i-003", sku:"SHP-001", name:"Shampoo Keratin 500ml", category:"CONSUMABLE", branch:"Sudirman", stock:15, minStock:5, unit:"botol", buyPrice:25000, price:0, isActive:true },
  { id:"i-004", sku:"SLT-001", name:"Silet Feather Hi-Sharp", category:"CONSUMABLE", branch:"Dago", stock:120, minStock:30, unit:"pcs", buyPrice:3000, price:0, isActive:true },
  { id:"i-005", sku:"SPF-001", name:"Hair Spray Strong Hold", category:"RETAIL", branch:"Seminyak", stock:22, minStock:10, unit:"pcs", buyPrice:30000, price:65000, isActive:true },
  { id:"i-006", sku:"SAN-001", name:"Sanitizer Spray 250ml", category:"CONSUMABLE", branch:"Kemang", stock:3, minStock:8, unit:"botol", buyPrice:12000, price:0, isActive:true },
  { id:"i-007", sku:"TOW-001", name:"Handuk Barbershop", category:"CONSUMABLE", branch:"Sudirman", stock:36, minStock:15, unit:"pcs", buyPrice:18000, price:0, isActive:true },
  { id:"i-008", sku:"PLY-001", name:"Clay Pomade Premium", category:"RETAIL", branch:"Dago", stock:5, minStock:10, unit:"pcs", buyPrice:50000, price:95000, isActive:true },
];

const EMPTY_FORM: Omit<InvItem, "id"> = {
  sku: "", name: "", category: "RETAIL", branch: "Sudirman",
  stock: 0, minStock: 5, unit: "pcs", buyPrice: 0, price: 0, isActive: true,
};

function fmtRp(n: number) { return n === 0 ? "-" : `Rp ${n.toLocaleString("id-ID")}`; }

export function InventoryPageClient() {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();

  const [items, setItems] = useState<InvItem[]>(INITIAL_ITEMS);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<InvItem, "id">>(EMPTY_FORM);
  const [delTarget, setDelTarget] = useState<InvItem | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState<"add" | "edit" | "delete">("add");
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [stockOpnameOpen, setStockOpnameOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"stock" | "catalog">("stock");

  const isSuperAdmin = user.role === "SUPER_ADMIN";

  const set = useCallback((field: string, value: unknown) => setForm((p) => ({ ...p, [field]: value })), []);

  function canAdd() { return isSuperAdmin || hasActionPermission(user.role, "inventory_add", actionPermissionMatrix); }
  function canEdit() { return isSuperAdmin || hasActionPermission(user.role, "inventory_edit", actionPermissionMatrix); }
  function canDelete() { return isSuperAdmin || hasActionPermission(user.role, "inventory_delete", actionPermissionMatrix); }

  function openAdd() {
    if (!canAdd()) { toast("Anda tidak memiliki izin menambah barang.", "error"); return; }
    setForm(EMPTY_FORM); setEditId(null); setPinAction("add");
    if (isSuperAdmin) { setDialogOpen(true); return; }
    setPendingAction(() => () => setDialogOpen(true));
    setPinModalOpen(true);
  }

  function openEdit(item: InvItem) {
    if (!canEdit()) { toast("Anda tidak memiliki izin mengedit barang.", "error"); return; }
    setForm({ ...item }); setEditId(item.id); setPinAction("edit");
    if (isSuperAdmin) { setDialogOpen(true); return; }
    setPendingAction(() => () => setDialogOpen(true));
    setPinModalOpen(true);
  }

  function openDelete(item: InvItem) {
    if (!canDelete()) { toast("Anda tidak memiliki izin menghapus barang.", "error"); return; }
    setPinAction("delete");
    if (isSuperAdmin) { setDelTarget(item); return; }
    setPendingAction(() => () => setDelTarget(item));
    setPinModalOpen(true);
  }

  function handleSave() {
    if (!form.name.trim() || !form.sku.trim()) return;
    if (editId) {
      setItems((p) => p.map((it) => (it.id === editId ? { ...it, ...form } : it)));
      toast("Data barang berhasil diperbarui.", "success");
    } else {
      setItems((p) => [...p, { id: `i-${Date.now()}`, ...form }]);
      toast("Barang baru berhasil ditambahkan.", "success");
    }
    setDialogOpen(false);
  }

  function handleDelete() {
    if (delTarget) {
      setItems((p) => p.filter((it) => it.id !== delTarget.id));
      toast(`Barang "${delTarget.name}" berhasil dihapus/dinonaktifkan.`, "success");
    }
    setDelTarget(null);
  }

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((it) =>
      it.name.toLowerCase().includes(q) || it.sku.toLowerCase().includes(q) || it.category.toLowerCase().includes(q)
    );
  }, [items, search]);

  const lowStock = items.filter((i) => i.stock <= i.minStock && i.isActive).length;
  const retailTotal = items.filter((i) => i.category === "RETAIL").length;
  const consumableTotal = items.filter((i) => i.category === "CONSUMABLE").length;

  const PIN_LABELS: Record<string, string> = {
    add: "Otorisasi PIN: Tambah Barang Inventaris",
    edit: "Otorisasi PIN: Edit Data Barang",
    delete: "Otorisasi PIN: Hapus/Nonaktifkan Barang",
  };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      {/* Page Header */}
      <motion.div variants={up} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <Boxes className="h-5 w-5 text-cyan-500" /> Inventory &amp; Katalog
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Manajemen inventaris stok &amp; katalog produk/layanan POS.</p>
        </div>
      </motion.div>

      {/* Tab Bar */}
      <motion.div variants={up} className="flex gap-2">
        <button type="button" onClick={() => setActiveTab("stock")}
          className={cn("rounded-xl px-4 py-2 text-sm font-medium transition-all border",
            activeTab === "stock" ? "bg-cyan-400/10 border-cyan-400/40 text-cyan-700 dark:text-cyan-300" : "border-white/20 bg-white/5 text-slate-600 dark:text-slate-400")}>
          <Package className="inline h-4 w-4 mr-1.5" /> Stok Barang
        </button>
        <button type="button" onClick={() => setActiveTab("catalog")}
          className={cn("rounded-xl px-4 py-2 text-sm font-medium transition-all border",
            activeTab === "catalog" ? "bg-cyan-400/10 border-cyan-400/40 text-cyan-700 dark:text-cyan-300" : "border-white/20 bg-white/5 text-slate-600 dark:text-slate-400")}>
          <Tags className="inline h-4 w-4 mr-1.5" /> Katalog POS
        </button>
      </motion.div>

      {/* ── Catalog Tab ── */}
      {activeTab === "catalog" && <CatalogManagement />}

      {/* ── Stock Tab ── */}
      {activeTab === "stock" && (<>
      <motion.div variants={up} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {canAdd() && (
          <div className="flex gap-2 shrink-0">
            <Button variant="glass" onClick={() => setStockOpnameOpen(true)}>
              <ClipboardList className="h-4 w-4" /> Stock Opname
            </Button>
            <Button variant="primary" onClick={openAdd}>
              <Plus className="h-4 w-4" /> Tambah Barang Baru
            </Button>
          </div>
        )}
      </motion.div>

      <motion.div variants={up} className="grid gap-3 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 dark:bg-white/5"><Package className="h-5 w-5 text-slate-400" /></div>
          <div><p className="text-xs text-slate-500">Total SKU</p><p className="text-2xl font-bold text-slate-900 dark:text-white">{items.length}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/15"><ShoppingCart className="h-5 w-5 text-cyan-500" /></div>
          <div><p className="text-xs text-slate-500">Retail / Consumable</p><p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{retailTotal} / {consumableTotal}</p></div>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-red-500/15"><AlertTriangle className="h-5 w-5 text-red-500" /></div>
          <div><p className="text-xs text-slate-500">Stok di Bawah Minimum</p><p className="text-2xl font-bold text-red-600 dark:text-red-400">{lowStock}</p></div>
        </CardContent></Card>
      </motion.div>

      <motion.div variants={up}>
        <Card className="glass-card">
          <CardHeader className="pb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Daftar Stok</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input placeholder="Cari nama, SKU, kategori..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-6">
            {/* Mobile: Stacked Cards */}
            <div className="flex flex-col gap-2.5 p-3 sm:hidden">
              {filteredItems.map((item) => {
                const isLow = item.stock <= item.minStock;
                return (
                  <article key={item.id} className="space-y-2 rounded-2xl border border-white/15 bg-white/5 p-3 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.name}</p>
                        <p className="text-[11px] font-mono text-slate-500">{item.sku}</p>
                      </div>
                      <Badge variant={item.category === "RETAIL" ? "cyan" : "glass"} className="shrink-0 text-[10px]">{item.category}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                      <div className="flex justify-between"><span className="text-slate-500">Stok</span><span className={cn("font-bold tabular-nums", isLow ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400")}>{item.stock} {item.unit}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Min Stok</span><span className="tabular-nums text-slate-500">{item.minStock}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Beli</span><span className="tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(item.buyPrice)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Jual</span><span className="tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(item.price)}</span></div>
                    </div>
                    {(canEdit() || canDelete()) && (
                      <div className="flex justify-end gap-1">
                        {canEdit() && <Button variant="ghost" size="sm" onClick={() => openEdit(item)} className="h-7 px-2 text-[10px]"><Pencil className="h-3 w-3" /> Edit</Button>}
                        {canDelete() && <Button variant="ghost" size="sm" onClick={() => openDelete(item)} className="h-7 px-2 text-[10px] text-red-500"><Trash2 className="h-3 w-3" /> Hapus</Button>}
                      </div>
                    )}
                  </article>
                );
              })}
              {filteredItems.length === 0 && <p className="py-6 text-center text-xs text-slate-500">Tidak ada barang ditemukan.</p>}
            </div>
            {/* Desktop: Data Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="pb-2 pr-4">SKU</th><th className="pb-2 pr-4">Nama Produk</th><th className="pb-2 pr-4">Kategori</th>
                  <th className="pb-2 pr-4 text-right">Stok</th><th className="pb-2 pr-4">Satuan</th>
                  <th className="pb-2 pr-4 text-right">Harga Beli</th><th className="pb-2 pr-4 text-right">Harga Jual</th>
                  <th className="pb-2 pr-4 text-right">Min Stok</th>
                  {(canEdit() || canDelete()) && <th className="pb-2 text-right">Aksi</th>}
                </tr></thead>
                <tbody>{filteredItems.map((item) => {
                  const isLow = item.stock <= item.minStock;
                  return (
                    <tr key={item.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">{item.sku}</td>
                      <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{item.name}</td>
                      <td className="py-2.5 pr-4"><Badge variant={item.category === "RETAIL" ? "cyan" : "glass"} className="text-[10px]">{item.category}</Badge></td>
                      <td className={cn("py-2.5 pr-4 text-right font-bold tabular-nums", isLow ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400")}>{item.stock}</td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400">{item.unit}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(item.buyPrice)}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{fmtRp(item.price)}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-slate-500">{item.minStock}</td>
                      {(canEdit() || canDelete()) && (
                        <td className="py-2.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {canEdit() && <Button variant="ghost" size="sm" onClick={() => openEdit(item)} title="Edit Barang"><Pencil className="h-3.5 w-3.5" /></Button>}
                            {canDelete() && <Button variant="ghost" size="sm" onClick={() => openDelete(item)} className="text-red-500 hover:text-red-700" title="Hapus Barang"><Trash2 className="h-3.5 w-3.5" /></Button>}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
                {filteredItems.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-sm text-slate-500">Tidak ada barang ditemukan.</td></tr>}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
{/*PLACEHOLDER_DIALOGS*/}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editId ? <Edit3 className="h-5 w-5 text-cyan-500" /> : <PackagePlus className="h-5 w-5 text-cyan-500" />}
              {editId ? "Edit Data Barang" : "Tambah Barang Baru"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="space-y-2"><Label>SKU / Barcode</Label><Input value={form.sku} onChange={(e) => set("sku", e.target.value)} placeholder="PMD-003" /></div>
              <div className="space-y-2"><Label>Kategori</Label><Select value={form.category} onChange={(e) => set("category", e.target.value)}><option value="RETAIL">Retail</option><option value="CONSUMABLE">Consumable</option></Select></div>
            </div>
            <div className="space-y-2"><Label>Nama Produk</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Pomade Premium 150gr" /></div>
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="space-y-2"><Label>Cabang</Label><Select value={form.branch} onChange={(e) => set("branch", e.target.value)}><option value="Sudirman">Sudirman</option><option value="Kemang">Kemang</option><option value="Dago">Dago</option><option value="Seminyak">Seminyak</option></Select></div>
              <div className="space-y-2"><Label>Satuan</Label><Select value={form.unit} onChange={(e) => set("unit", e.target.value)}><option value="pcs">Pcs</option><option value="botol">Botol</option><option value="box">Box</option><option value="lusin">Lusin</option></Select></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-4">
              <div className="space-y-2"><Label>Stok</Label><Input type="number" value={form.stock} onChange={(e) => set("stock", Number(e.target.value))} /></div>
              <div className="space-y-2"><Label>Min Stok</Label><Input type="number" value={form.minStock} onChange={(e) => set("minStock", Number(e.target.value))} /></div>
              <div className="space-y-2"><Label>Harga Beli (Rp)</Label><Input type="number" value={form.buyPrice} onChange={(e) => set("buyPrice", Number(e.target.value))} /></div>
            </div>
            <div className="space-y-2"><Label>Harga Jual (Rp)</Label><Input type="number" value={form.price} onChange={(e) => set("price", Number(e.target.value))} /></div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <Button variant="primary" onClick={handleSave}>{editId ? "Simpan Perubahan" : "Tambah Barang"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" /> Hapus / Nonaktifkan Barang?
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Anda yakin ingin menghapus barang <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</span> (SKU: {delTarget?.sku})?
          </p>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
            <DialogClose asChild><Button variant="destructive" onClick={handleDelete}>Hapus Barang</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StockOpnameForm open={stockOpnameOpen} onOpenChange={setStockOpnameOpen} />
      <SupervisorPinModal
        open={pinModalOpen}
        onOpenChange={setPinModalOpen}
        actionId={`inventory_${pinAction}`}
        actionLabel={PIN_LABELS[pinAction]}
        onAuthorized={() => { pendingAction?.(); setPendingAction(null); }}
      />
      </>)}
    </motion.div>
  );
}
