"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Boxes, AlertTriangle, Package, Plus, Pencil, Trash2,
  Search, PackagePlus, ClipboardList, Tags, Layers, DollarSign,
  History
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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
import { cn, formatRupiah } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const up = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

interface InvItem {
  id: string;
  sku: string;
  name: string;
  category: "RETAIL" | "CONSUMABLE" | "SERVICE";
  branch: string;
  stock: number;
  minStock: number;
  unit: string;
  buyPrice: number;
  price: number;
  commissionRate: number;
  isActive: boolean;
}

interface MutationRecord {
  id: string;
  date: string;
  type: "IN" | "OUT" | "ADJUST";
  qty: number;
  notes: string;
  operator: string;
}

const INITIAL_ITEMS: InvItem[] = [
  { id: "i-001", sku: "PMD-001", name: "Pomade Matte 80gr", category: "RETAIL", branch: "Sudirman", stock: 48, minStock: 12, unit: "pcs", buyPrice: 35000, price: 75000, commissionRate: 10, isActive: true },
  { id: "i-002", sku: "PMD-002", name: "Pomade Classic 100gr", category: "RETAIL", branch: "Kemang", stock: 8, minStock: 12, unit: "pcs", buyPrice: 40000, price: 85000, commissionRate: 10, isActive: true },
  { id: "i-003", sku: "SHP-001", name: "Shampoo Keratin 500ml", category: "CONSUMABLE", branch: "Sudirman", stock: 15, minStock: 5, unit: "botol", buyPrice: 25000, price: 0, commissionRate: 0, isActive: true },
  { id: "i-004", sku: "SLT-001", name: "Silet Feather Hi-Sharp", category: "CONSUMABLE", branch: "Dago", stock: 120, minStock: 30, unit: "pcs", buyPrice: 3000, price: 0, commissionRate: 0, isActive: true },
  { id: "i-005", sku: "SPF-001", name: "Hair Spray Strong Hold", category: "RETAIL", branch: "Seminyak", stock: 22, minStock: 10, unit: "pcs", buyPrice: 30000, price: 65000, commissionRate: 10, isActive: true },
  { id: "i-006", sku: "SAN-001", name: "Sanitizer Spray 250ml", category: "CONSUMABLE", branch: "Kemang", stock: 3, minStock: 8, unit: "botol", buyPrice: 12000, price: 0, commissionRate: 0, isActive: true },
  { id: "i-007", sku: "TOW-001", name: "Handuk Barbershop", category: "CONSUMABLE", branch: "Sudirman", stock: 36, minStock: 15, unit: "pcs", buyPrice: 18000, price: 0, commissionRate: 0, isActive: true },
  { id: "i-008", sku: "PLY-001", name: "Clay Pomade Premium", category: "RETAIL", branch: "Dago", stock: 5, minStock: 10, unit: "pcs", buyPrice: 50000, price: 95000, commissionRate: 12, isActive: true },
  { id: "i-009", sku: "SVC-001", name: "Gentleman Haircut & Wash", category: "SERVICE", branch: "Sudirman", stock: 999, minStock: 0, unit: "sesi", buyPrice: 0, price: 80000, commissionRate: 35, isActive: true },
  { id: "i-010", sku: "SVC-002", name: "Beard Trim & Hot Towel", category: "SERVICE", branch: "Kemang", stock: 999, minStock: 0, unit: "sesi", buyPrice: 0, price: 50000, commissionRate: 30, isActive: true },
];

const INITIAL_MUTATIONS: Record<string, MutationRecord[]> = {
  "i-001": [
    { id: "m-101", date: "2026-09-28 14:20", type: "IN", qty: 24, notes: "Pembelian Supplier PT Barbershop Jaya", operator: "Manager Warehouse" },
    { id: "m-102", date: "2026-09-27 18:45", type: "OUT", qty: 2, notes: "Penjualan POS Trx #TRX-9901", operator: "Kasir Budi" },
  ],
  "i-002": [
    { id: "m-201", date: "2026-09-29 09:15", type: "OUT", qty: 4, notes: "Penjualan POS Trx #TRX-9942", operator: "Kasir Budi" },
    { id: "m-202", date: "2026-09-25 11:30", type: "ADJUST", qty: -2, notes: "Kerusakan produk / botol pecah", operator: "Supervisor Doni" },
  ],
  "i-006": [
    { id: "m-601", date: "2026-09-26 10:00", type: "OUT", qty: 5, notes: "Pengeluaran pemakaian internal cabang", operator: "Barber Agus" },
  ],
};

const EMPTY_FORM: Omit<InvItem, "id"> = {
  sku: "",
  name: "",
  category: "RETAIL",
  branch: "Sudirman",
  stock: 0,
  minStock: 5,
  unit: "pcs",
  buyPrice: 0,
  price: 0,
  commissionRate: 0,
  isActive: true,
};

function fmtRp(n: number) {
  return n === 0 ? "-" : formatRupiah(n);
}
export function InventoryPageClient() {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();

  const [items, setItems] = useState<InvItem[]>(INITIAL_ITEMS);
  const [mutations, setMutations] = useState<Record<string, MutationRecord[]>>(INITIAL_MUTATIONS);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<InvItem, "id">>(EMPTY_FORM);
  const [delTarget, setDelTarget] = useState<InvItem | null>(null);

  const [adjustTarget, setAdjustTarget] = useState<InvItem | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(0);
  const [adjustType, setAdjustType] = useState<"ADD" | "SUBTRACT">("ADD");
  const [adjustReason, setAdjustReason] = useState<string>("");

  const [historyTarget, setHistoryTarget] = useState<InvItem | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState<"add" | "edit" | "delete" | "adjust">("add");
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

  function openAdjust(item: InvItem) {
    if (!canEdit()) { toast("Anda tidak memiliki izin penyesuaian stok.", "error"); return; }
    setAdjustTarget(item);
    setAdjustQty(0);
    setAdjustType("ADD");
    setAdjustReason("");
  }
  function submitAdjust() {
    if (!adjustTarget || adjustQty <= 0) {
      toast("Masukkan kuantitas penyesuaian yang valid.", "error");
      return;
    }
    if (!adjustReason.trim()) {
      toast("Alasan penyesuaian stok wajib diisi.", "error");
      return;
    }

    const doAdjust = () => {
      const delta = adjustType === "ADD" ? adjustQty : -adjustQty;
      const newStock = Math.max(0, adjustTarget.stock + delta);
      setItems((prev) => prev.map((i) => (i.id === adjustTarget.id ? { ...i, stock: newStock } : i)));

      const newRecord: MutationRecord = {
        id: "m-" + Date.now(),
        date: new Date().toISOString().slice(0, 16).replace("T", " "),
        type: "ADJUST",
        qty: delta,
        notes: "Adjustment (" + (adjustType === "ADD" ? "Penambahan" : "Pengurangan") + "): " + adjustReason,
        operator: user.name || "Supervisor",
      };

      setMutations((prev) => ({
        ...prev,
        [adjustTarget.id]: [newRecord, ...(prev[adjustTarget.id] || [])],
      }));

      toast("Stok " + adjustTarget.name + " berhasil disesuaikan menjadi " + newStock + " " + adjustTarget.unit + ".", "success");
      setAdjustTarget(null);
    };

    if (isSuperAdmin) {
      doAdjust();
    } else {
      setPinAction("adjust");
      setPendingAction(() => doAdjust);
      setPinModalOpen(true);
    }
  }

  function handleSave() {
    if (!form.name.trim() || !form.sku.trim()) {
      toast("Nama produk dan SKU wajib diisi.", "error");
      return;
    }
    if (editId) {
      setItems((p) => p.map((it) => (it.id === editId ? { ...it, ...form } : it)));
      toast("Data barang berhasil diperbarui.", "success");
    } else {
      const newItemId = "i-" + Date.now();
      setItems((p) => [...p, { id: newItemId, ...form }]);
      toast("Barang baru berhasil ditambahkan.", "success");
    }
    setDialogOpen(false);
  }

  function handleDelete() {
    if (delTarget) {
      setItems((p) => p.filter((it) => it.id !== delTarget.id));
      toast('Barang "' + delTarget.name + '" berhasil dihapus/dinonaktifkan.', "success");
    }
    setDelTarget(null);
  }

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((it) => {
      const matchesSearch = it.name.toLowerCase().includes(q) || it.sku.toLowerCase().includes(q) || it.category.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === "ALL" || it.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  const lowStockCount = useMemo(() => items.filter((i) => i.category !== "SERVICE" && i.stock <= i.minStock && i.isActive).length, [items]);
  const totalAssetValue = useMemo(() => items.filter((i) => i.category !== "SERVICE").reduce((sum, i) => sum + i.stock * i.buyPrice, 0), [items]);
  const categoriesCount = useMemo(() => new Set(items.map((i) => i.category)).size, [items]);

  const PIN_LABELS: Record<string, string> = {
    add: "Otorisasi PIN: Tambah Produk / Layanan",
    edit: "Otorisasi PIN: Edit Data / Harga Barang",
    delete: "Otorisasi PIN: Hapus/Nonaktifkan Barang",
    adjust: "Otorisasi PIN: Penyesuaian Stok (Adjust)",
  };
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
      <motion.div variants={up} className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h1 className="flex items-center gap-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <Boxes className="h-5 w-5 sm:h-6 sm:w-6 text-cyan-500" /> Inventory &amp; Stok Produk
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Manajemen stok retail, consumable, layanan POS &amp; penyesuaian opname.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canAdd() && (
            <div className="flex w-full sm:w-auto items-center gap-2">
              <Button variant="glass" size="sm" onClick={() => setStockOpnameOpen(true)} className="flex-1 sm:flex-none text-xs sm:text-sm h-9">
                <ClipboardList className="h-4 w-4 mr-1.5" /> Stock Opname
              </Button>
              <Button variant="primary" size="sm" onClick={openAdd} className="flex-1 sm:flex-none text-xs sm:text-sm h-9">
                <Plus className="h-4 w-4 mr-1.5" /> + Tambah Produk
              </Button>
            </div>
          )}
        </div>
      </motion.div>

      <motion.div variants={up} className="flex gap-2 border-b border-white/10 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("stock")}
          className={cn(
            "rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all border",
            activeTab === "stock"
              ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-600 dark:text-cyan-300 shadow-sm"
              : "border-white/10 bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/10"
          )}
        >
          <Package className="inline h-3.5 w-3.5 mr-1.5" /> Stok Barang &amp; Layanan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("catalog")}
          className={cn(
            "rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all border",
            activeTab === "catalog"
              ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-600 dark:text-cyan-300 shadow-sm"
              : "border-white/10 bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/10"
          )}
        >
          <Tags className="inline h-3.5 w-3.5 mr-1.5" /> Katalog POS
        </button>
      </motion.div>

      {activeTab === "catalog" && <CatalogManagement />}
      {activeTab === "stock" && (
        <>
          <motion.div variants={up} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
            <Card className="glass-card">
              <CardContent className="p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3">
                <div className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl bg-cyan-500/10 text-cyan-500 shrink-0">
                  <Package className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs text-slate-500 truncate">Total SKU / Item</p>
                  <p className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {items.length} <span className="text-[10px] font-normal text-slate-400">item</span>
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardContent className="p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3">
                <div className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl bg-red-500/10 text-red-500 shrink-0">
                  <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs text-slate-500 truncate">Stok Menipis (Alert)</p>
                  <p className="text-base sm:text-xl font-extrabold text-red-600 dark:text-red-400 tabular-nums">
                    {lowStockCount} <span className="text-[10px] font-normal text-slate-400">SKU</span>
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardContent className="p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3">
                <div className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500 shrink-0">
                  <DollarSign className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs text-slate-500 truncate">Nilai Aset Stok</p>
                  <p className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                    {formatRupiah(totalAssetValue)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardContent className="p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3">
                <div className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl bg-purple-500/10 text-purple-500 shrink-0">
                  <Layers className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs text-slate-500 truncate">Total Kategori</p>
                  <p className="text-base sm:text-xl font-extrabold text-purple-600 dark:text-purple-400 tabular-nums">
                    {categoriesCount} <span className="text-[10px] font-normal text-slate-400">tipe</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={up} className="glass-card p-3 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <div className="relative w-full flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Cari nama produk, SKU, barcode..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 text-xs sm:text-sm h-9 w-full bg-white/5"
                />
              </div>
              <div className="w-full sm:w-48">
                <Select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full text-xs sm:text-sm h-9 bg-white/5"
                >
                  <option value="ALL">Semua Kategori</option>
                  <option value="RETAIL">Produk Retail</option>
                  <option value="CONSUMABLE">Internal Consumable</option>
                  <option value="SERVICE">Layanan / Jasa</option>
                </Select>
              </div>
            </div>
            {/* ── 2. Mobile Stacked Inventory Cards (sm:hidden) ── */}
            <div className="flex flex-col gap-2.5 sm:hidden pt-1">
              {filteredItems.map((item) => {
                const isService = item.category === "SERVICE";
                const isLow = !isService && item.stock <= item.minStock;

                return (
                  <article
                    key={item.id}
                    className="space-y-2.5 rounded-2xl border border-white/15 bg-white/5 p-3.5 backdrop-blur-sm dark:border-white/10"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{item.name}</h4>
                        <p className="text-[11px] font-mono text-slate-500">SKU: {item.sku}</p>
                      </div>
                      <Badge
                        variant={item.category === "RETAIL" ? "cyan" : item.category === "SERVICE" ? "warning" : "glass"}
                        className="shrink-0 text-[10px] uppercase font-semibold"
                      >
                        {item.category === "RETAIL" ? "Produk" : item.category === "SERVICE" ? "Layanan" : "Consumable"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-white/5 p-2 text-xs border border-white/10">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">Sisa Stok:</span>
                        {isService ? (
                          <span className="font-bold text-cyan-600 dark:text-cyan-400">Unlimited (Jasa)</span>
                        ) : (
                          <span
                            className={cn(
                              "font-extrabold tabular-nums px-2 py-0.5 rounded-md text-xs",
                              isLow
                                ? "bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30"
                                : "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                            )}
                          >
                            {item.stock} {item.unit} {isLow && "(Menipis!)"}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 font-medium">Cabang: {item.branch}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs border-t border-white/10 pt-2">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Harga Jual:</span>
                        <span className="font-extrabold text-cyan-600 dark:text-cyan-400 text-xs sm:text-sm">
                          {fmtRp(item.price)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">HPP / Harga Beli:</span>
                        <span className="font-semibold text-slate-600 dark:text-slate-300 text-xs">
                          {fmtRp(item.buyPrice)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-white/10">
                      {!isService && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openAdjust(item)}
                          className="h-7 px-2.5 text-[11px] text-amber-600 dark:text-amber-400 hover:bg-amber-400/10"
                        >
                          <PackagePlus className="h-3 w-3 mr-1" /> Adjust
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setHistoryTarget(item)}
                        className="h-7 px-2.5 text-[11px] text-slate-600 dark:text-slate-400 hover:bg-white/10"
                      >
                        <History className="h-3 w-3 mr-1" /> Mutasi
                      </Button>
                      {canEdit() && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(item)}
                          className="h-7 px-2.5 text-[11px] text-cyan-600 dark:text-cyan-400 hover:bg-cyan-400/10"
                        >
                          <Pencil className="h-3 w-3 mr-1" /> Edit
                        </Button>
                      )}
                      {canDelete() && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDelete(item)}
                          className="h-7 px-2 text-[11px] text-red-500 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
              {filteredItems.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-white/15 rounded-2xl">
                  Tidak ada barang atau layanan ditemukan.
                </div>
              )}
            </div>
            {/* ── Desktop Data Table (hidden sm:block) ── */}
            <div className="hidden sm:block w-full overflow-x-auto rounded-xl border border-white/10 bg-white/5">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3">SKU</th>
                    <th className="py-3 px-3">Nama Produk / Layanan</th>
                    <th className="py-3 px-3">Kategori</th>
                    <th className="py-3 px-3">Cabang</th>
                    <th className="py-3 px-3 text-right">Stok</th>
                    <th className="py-3 px-3 text-right">HPP / Beli</th>
                    <th className="py-3 px-3 text-right">Harga Jual</th>
                    <th className="py-3 px-3 text-right">Min Stok</th>
                    <th className="py-3 px-3 text-center">Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredItems.map((item) => {
                    const isService = item.category === "SERVICE";
                    const isLow = !isService && item.stock <= item.minStock;

                    return (
                      <tr key={item.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">{item.sku}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{item.name}</td>
                        <td className="py-2.5 px-3">
                          <Badge
                            variant={item.category === "RETAIL" ? "cyan" : item.category === "SERVICE" ? "warning" : "glass"}
                            className="text-[10px]"
                          >
                            {item.category}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 text-slate-400">{item.branch}</td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums">
                          {isService ? (
                            <span className="text-cyan-500 font-normal">∞</span>
                          ) : (
                            <span className={cn(isLow ? "text-red-500" : "text-emerald-500")}>
                              {item.stock} {item.unit}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-300">{fmtRp(item.buyPrice)}</td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums text-cyan-500">{fmtRp(item.price)}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-500">{isService ? "-" : item.minStock}</td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            {!isService && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openAdjust(item)}
                                className="h-7 w-7 p-0 text-amber-500 hover:bg-amber-400/10"
                                title="Adjust Stok"
                              >
                                <PackagePlus className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setHistoryTarget(item)}
                              className="h-7 w-7 p-0 text-slate-400 hover:bg-white/10"
                              title="Riwayat Mutasi"
                            >
                              <History className="h-3.5 w-3.5" />
                            </Button>
                            {canEdit() && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEdit(item)}
                                className="h-7 w-7 p-0 text-cyan-500 hover:bg-cyan-400/10"
                                title="Edit Item"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {canDelete() && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openDelete(item)}
                                className="h-7 w-7 p-0 text-red-500 hover:bg-red-400/10"
                                title="Hapus Item"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-xs text-slate-400">
                        Tidak ada barang ditemukan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        </>
      )}
      {/* ── 3. Modal Dialog Responsif "Tambah / Edit Produk" ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[92vw] max-w-xl rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg font-bold">
              <Boxes className="h-5 w-5 text-cyan-500" />
              {editId ? "Edit Data Produk / Layanan" : "+ Tambah Produk / Layanan Baru"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">Tipe Kategori</Label>
              <Select value={form.category} onChange={(e) => set("category", e.target.value)} className="h-9 text-xs">
                <option value="RETAIL">Produk Retail (POS)</option>
                <option value="CONSUMABLE">Internal Consumable</option>
                <option value="SERVICE">Layanan / Jasa Barber</option>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">SKU / Barcode Kode</Label>
              <Input
                value={form.sku}
                onChange={(e) => set("sku", e.target.value)}
                placeholder="mis. PMD-003 / SVC-005"
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <Label className="text-xs">Nama Produk / Layanan</Label>
              <Input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="mis. Pomade Premium Hair Wax 100gr"
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Penugasan Cabang</Label>
              <Select value={form.branch} onChange={(e) => set("branch", e.target.value)} className="h-9 text-xs">
                <option value="Sudirman">Sudirman</option>
                <option value="Kemang">Kemang</option>
                <option value="Dago">Dago</option>
                <option value="Seminyak">Seminyak</option>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Satuan</Label>
              <Select value={form.unit} onChange={(e) => set("unit", e.target.value)} className="h-9 text-xs">
                <option value="pcs">Pcs / Buah</option>
                <option value="botol">Botol</option>
                <option value="box">Box</option>
                <option value="sesi">Sesi (Layanan)</option>
              </Select>
            </div>

            {form.category !== "SERVICE" && (
              <>
                <div className="space-y-1">
                  <Label className="text-xs">Stok Awal</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => set("stock", Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Minimum Stok Alert</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.minStock}
                    onChange={(e) => set("minStock", Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <Label className="text-xs">Harga Beli / HPP (Rp)</Label>
              <Input
                type="number"
                min={0}
                value={form.buyPrice}
                onChange={(e) => set("buyPrice", Number(e.target.value))}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Harga Jual POS (Rp)</Label>
              <Input
                type="number"
                min={0}
                value={form.price}
                onChange={(e) => set("price", Number(e.target.value))}
                className="h-9 text-xs font-bold text-cyan-600 dark:text-cyan-400"
              />
            </div>

            {form.category === "SERVICE" && (
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs">Komisi Barber (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.commissionRate}
                  onChange={(e) => set("commissionRate", Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <DialogClose asChild>
              <Button variant="ghost" className="w-full sm:w-auto text-xs">
                Batal
              </Button>
            </DialogClose>
            <Button variant="primary" onClick={handleSave} className="w-full sm:w-auto text-xs">
              {editId ? "Simpan Perubahan" : "+ Tambah Produk"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* ── Modal Penyesuaian Stok (Quick Adjust) ── */}
      <Dialog open={!!adjustTarget} onOpenChange={(o) => { if (!o) setAdjustTarget(null); }}>
        <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-amber-500">
              <PackagePlus className="h-5 w-5" /> Penyesuaian Stok (Stock Adjustment)
            </DialogTitle>
          </DialogHeader>

          {adjustTarget && (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white text-sm">{adjustTarget.name}</p>
                <p className="text-[11px] text-slate-400 font-mono">SKU: {adjustTarget.sku}</p>
                <p className="text-xs text-slate-300">
                  Stok Saat Ini: <span className="font-bold text-cyan-400">{adjustTarget.stock} {adjustTarget.unit}</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Jenis Penyesuaian</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustType("ADD")}
                    className={cn(
                      "rounded-xl border p-2 text-center text-xs font-bold transition-all",
                      adjustType === "ADD"
                        ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-400"
                        : "border-white/10 bg-white/5 text-slate-400"
                    )}
                  >
                    + Tambah Stok (Stock In)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType("SUBTRACT")}
                    className={cn(
                      "rounded-xl border p-2 text-center text-xs font-bold transition-all",
                      adjustType === "SUBTRACT"
                        ? "border-red-500/50 bg-red-500/20 text-red-400"
                        : "border-white/10 bg-white/5 text-slate-400"
                    )}
                  >
                    - Kurangi Stok (Stock Out)
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Jumlah Kuantitas ({adjustTarget.unit})</Label>
                <Input
                  type="number"
                  min={1}
                  value={adjustQty || ""}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  placeholder="mis. 5"
                  className="h-9 text-sm font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Alasan Penyesuaian (Wajib)</Label>
                <Select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="h-9 text-xs"
                >
                  <option value="">-- Pilih Alasan --</option>
                  <option value="Kerusakan Barang / Expired">Kerusakan Barang / Expired</option>
                  <option value="Pengeluaran Internal Barbershop">Pengeluaran Internal Barbershop</option>
                  <option value="Koreksi Stock Opname">Koreksi Stock Opname</option>
                  <option value="Bonus / Sample Supplier">Bonus / Sample Supplier</option>
                  <option value="Retur ke Vendor">Retur ke Vendor</option>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
            <DialogClose asChild>
              <Button variant="ghost" className="w-full sm:w-auto text-xs">
                Batal
              </Button>
            </DialogClose>
            <Button variant="primary" onClick={submitAdjust} className="w-full sm:w-auto text-xs">
              Simpan Adjustment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* ── Modal Riwayat Mutasi Stok ── */}
      <Dialog open={!!historyTarget} onOpenChange={(o) => { if (!o) setHistoryTarget(null); }}>
        <DialogContent className="w-[92vw] max-w-lg rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <History className="h-5 w-5 text-cyan-500" /> Riwayat Mutasi Stok
            </DialogTitle>
          </DialogHeader>

          {historyTarget && (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="font-bold text-slate-900 dark:text-white">{historyTarget.name}</p>
                <p className="text-[11px] font-mono text-slate-400">SKU: {historyTarget.sku}</p>
              </div>

              <div className="space-y-2">
                {(mutations[historyTarget.id] || []).length === 0 ? (
                  <p className="py-6 text-center text-slate-400 text-xs">Belum ada riwayat mutasi tercatat.</p>
                ) : (
                  (mutations[historyTarget.id] || []).map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start justify-between rounded-xl border border-white/10 bg-white/5 p-2.5"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "font-bold text-[11px]",
                              m.qty > 0 ? "text-emerald-400" : "text-red-400"
                            )}
                          >
                            {m.qty > 0 ? "+" + m.qty : m.qty} {historyTarget.unit}
                          </span>
                          <span className="text-[10px] text-slate-400">({m.type})</span>
                        </div>
                        <p className="text-[11px] text-slate-300">{m.notes}</p>
                        <p className="text-[10px] text-slate-500">{m.date} • Oleh {m.operator}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" className="w-full text-xs">
                Tutup
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Hapus */}
      <Dialog open={!!delTarget} onOpenChange={(o) => { if (!o) setDelTarget(null); }}>
        <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" /> Hapus / Nonaktifkan Barang?
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Anda yakin ingin menghapus barang <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</span> (SKU: {delTarget?.sku})?
          </p>
          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <DialogClose asChild><Button variant="ghost" className="w-full sm:w-auto text-xs">Batal</Button></DialogClose>
            <DialogClose asChild><Button variant="destructive" onClick={handleDelete} className="w-full sm:w-auto text-xs">Hapus Barang</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Form Stock Opname Modal */}
      <StockOpnameForm open={stockOpnameOpen} onOpenChange={setStockOpnameOpen} />

      {/* Supervisor PIN Modal */}
      <SupervisorPinModal
        open={pinModalOpen}
        onOpenChange={setPinModalOpen}
        actionId={"inventory_" + pinAction}
        actionLabel={PIN_LABELS[pinAction] || "Otorisasi PIN Supervisor"}
        onAuthorized={() => {
          pendingAction?.();
          setPendingAction(null);
        }}
      />
    </motion.div>
  );
}
