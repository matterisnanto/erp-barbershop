"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Eye,
  Filter,
  Loader2,
  PackageCheck,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Truck,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import {
  createStockTransferAction,
  fetchTransfersWorkspaceAction,
  transitionStockTransferAction,
} from "@/app/(dashboard)/supply-chain/actions";
import {
  DEMO_BRANCH_CODE,
  applyDemoTransferReceive,
  applyDemoTransferShip,
  demoDocumentNumber,
} from "@/lib/supply-chain/demo";
import {
  TRANSFER_STATUS_META,
  nextTransferAction,
  canRejectTransfer,
} from "@/lib/supply-chain/rules";
import type {
  DraftTransferLine,
  InventoryLine,
  StockTransfer,
  TransferStatus,
} from "@/lib/supply-chain/types";
import type { DataSource } from "@/lib/types/workspace";
import { cn, formatDate } from "@/lib/utils";

interface StockTransferConsoleProps {
  sourceBranchId: string;
  sourceBranchName: string;
  mode: DataSource;
  targets: { id: string; name: string; city: string }[];
  initialTransfers: StockTransfer[];
  initialInventory: InventoryLine[];
}

interface Flash {
  tone: "ok" | "warn" | "error";
  message: string;
}

const FLASH_STYLES: Record<Flash["tone"], string> = {
  ok: "border-emerald-400/30 bg-emerald-400/10 text-emerald-800 dark:text-emerald-100",
  warn: "border-amber-400/30 bg-amber-400/10 text-amber-800 dark:text-amber-100",
  error: "border-red-400/30 bg-red-400/10 text-red-700 dark:text-red-200",
};

const NOTES_LIMIT = 300;

const STATUS_TABS: { label: string; value: "ALL" | TransferStatus }[] = [
  { label: "Semua", value: "ALL" },
  { label: "Menunggu Approval", value: "PENDING" },
  { label: "Disetujui", value: "APPROVED" },
  { label: "Dalam Pengiriman", value: "SHIPPED" },
  { label: "Selesai", value: "RECEIVED" },
  { label: "Ditolak", value: "REJECTED" },
];

export function StockTransferConsole({
  sourceBranchId, sourceBranchName, mode, targets, initialTransfers, initialInventory,
}: StockTransferConsoleProps) {
  const isDemo = mode === "demo";
  const [transfers, setTransfers] = useState(initialTransfers);
  const [inventory, setInventory] = useState(initialInventory);
  const [targetBranchId, setTargetBranchId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<DraftTransferLine[]>([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TransferStatus>("ALL");
  const [suratJalanTransfer, setSuratJalanTransfer] = useState<StockTransfer | null>(null);
  const [detailTransfer, setDetailTransfer] = useState<StockTransfer | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pendingTransfer, setPendingTransfer] = useState<StockTransfer | null>(null);
  const [pendingNextStatus, setPendingNextStatus] = useState<TransferStatus | null>(null);

  const branchNameById = useMemo(() => {
    const map = new Map<string, string>([[sourceBranchId, sourceBranchName]]);
    for (const t of targets) map.set(t.id, t.name);
    return map;
  }, [sourceBranchId, sourceBranchName, targets]);

  const selectedProduct = useMemo(() => inventory.find((p) => p.productId === productId), [inventory, productId]);

  const stats = useMemo(() => {
    const inFlight = transfers.filter((t) => t.status === "PENDING" || t.status === "APPROVED");
    const shipping = transfers.filter((t) => t.status === "SHIPPED");
    return {
      awaitingDecision: inFlight.length,
      inTransit: shipping.length,
      inTransitUnits: shipping.reduce((s, t) => s + t.lines.reduce((a, l) => a + l.quantity, 0), 0),
      inbound: transfers.filter((t) => t.targetBranchId === sourceBranchId && t.status !== "RECEIVED" && t.status !== "REJECTED").length,
    };
  }, [transfers, sourceBranchId]);

  const filteredTransfers = useMemo(() => {
    return transfers.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (branchFilter === "OUTBOUND" && t.sourceBranchId !== sourceBranchId) return false;
      if (branchFilter === "INBOUND" && t.targetBranchId !== sourceBranchId) return false;
      if (branchFilter !== "ALL" && branchFilter !== "OUTBOUND" && branchFilter !== "INBOUND") {
        if (t.sourceBranchId !== branchFilter && t.targetBranchId !== branchFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const m1 = t.transferNumber.toLowerCase().includes(q);
        const m2 = (t.notes ?? "").toLowerCase().includes(q);
        const m3 = (branchNameById.get(t.sourceBranchId) ?? "").toLowerCase().includes(q);
        const m4 = (branchNameById.get(t.targetBranchId) ?? "").toLowerCase().includes(q);
        const m5 = t.lines.some((l) => l.productName.toLowerCase().includes(q) || l.sku.toLowerCase().includes(q));
        if (!m1 && !m2 && !m3 && !m4 && !m5) return false;
      }
      return true;
    });
  }, [transfers, statusFilter, branchFilter, searchQuery, sourceBranchId, branchNameById]);

  const refresh = useCallback(async () => {
    if (isDemo) return;
    setIsRefreshing(true);
    try {
      const r = await fetchTransfersWorkspaceAction({ branchId: sourceBranchId });
      if (!r.ok) { setFlash({ tone: "error", message: r.message }); return; }
      setTransfers(r.transfers); setInventory(r.inventory);
    } finally { setIsRefreshing(false); }
  }, [isDemo, sourceBranchId]);

  function addLine() {
    const product = inventory.find((l) => l.productId === productId);
    if (!product) { setError("Pilih barang terlebih dahulu."); return; }
    const parsed = Number.parseInt(quantity, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) { setError("Jumlah harus lebih besar dari 0."); return; }
    if (parsed > product.stockQty) {
      setError(`Stok ${product.productName} hanya ${product.stockQty}. Transfer tidak boleh melebihi stok.`);
      return;
    }
    setError(null);
    setLines((cur) => {
      const ex = cur.find((l) => l.productId === product.productId);
      if (ex) {
        const next = ex.quantity + parsed;
        if (next > product.stockQty) { setError(`Total transfer ${product.productName} melebihi stok (${product.stockQty}).`); return cur; }
        return cur.map((l) => l.productId === product.productId ? { ...l, quantity: next } : l);
      }
      return [...cur, { productId: product.productId, productName: product.productName, sku: product.sku, quantity: parsed, availableQty: product.stockQty }];
    });
    setProductId(""); setQuantity("1");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFlash(null); setError(null);
    if (!targetBranchId) { setError("Pilih cabang tujuan."); return; }
    if (lines.length === 0) { setError("Tambahkan minimal satu barang."); return; }
    setIsSubmitting(true);
    try {
      if (isDemo) {
        const seq = transfers.length + 1;
        const num = demoDocumentNumber("TRF", DEMO_BRANCH_CODE, seq);
        const tgt = targets.find((i) => i.id === targetBranchId);
        setTransfers((c) => [{ id: `demo-trf-new-${seq}`, transferNumber: num, sourceBranchId, sourceBranchName, targetBranchId, targetBranchName: tgt?.name ?? "Cabang tujuan", status: "PENDING" as const, notes: notes || null, createdAt: new Date().toISOString(), shippedAt: null, receivedAt: null, lines: lines.map((l) => ({ productId: l.productId, productName: l.productName, sku: l.sku, quantity: l.quantity })) }, ...c]);
        setFlash({ tone: "ok", message: `Transfer ${num} diajukan (mode demo).` });
        setLines([]); setNotes(""); setTargetBranchId(""); setIsCreateModalOpen(false); return;
      }
      const r = await createStockTransferAction({ sourceBranchId, targetBranchId, notes, lines: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })) });
      if (!r.ok) { setFlash({ tone: "error", message: r.message }); return; }
      setFlash({ tone: "ok", message: r.message });
      setLines([]); setNotes(""); setTargetBranchId(""); setIsCreateModalOpen(false); await refresh();
    } catch (cause) {
      setFlash({ tone: "error", message: cause instanceof Error ? cause.message : "Gagal mengajukan transfer." });
    } finally { setIsSubmitting(false); }
  }

  function handleTransition(transfer: StockTransfer, next: TransferStatus) {
    setPendingTransfer(transfer); setPendingNextStatus(next); setPinModalOpen(true);
  }

  async function executeTransition(transfer: StockTransfer, next: TransferStatus) {
    setFlash(null); setBusyId(transfer.id);
    try {
      if (isDemo) {
        if (next === "SHIPPED") setInventory((c) => applyDemoTransferShip(c, transfer));
        if (next === "RECEIVED" && transfer.targetBranchId === sourceBranchId) setInventory((c) => applyDemoTransferReceive(c, transfer));
        setTransfers((c) => c.map((e) => e.id === transfer.id ? { ...e, status: next, shippedAt: next === "SHIPPED" ? new Date().toISOString() : e.shippedAt, receivedAt: next === "RECEIVED" ? new Date().toISOString() : e.receivedAt } : e));
        const copy: Record<TransferStatus, string> = { PENDING: `Transfer ${transfer.transferNumber} dikembalikan (demo).`, APPROVED: `Transfer ${transfer.transferNumber} disetujui (demo).`, SHIPPED: `Transfer ${transfer.transferNumber} dikirim (demo).`, RECEIVED: `Transfer ${transfer.transferNumber} diterima (demo).`, REJECTED: `Transfer ${transfer.transferNumber} ditolak (demo).` };
        setFlash({ tone: next === "REJECTED" ? "warn" : "ok", message: copy[next] }); return;
      }
      const r = await transitionStockTransferAction({ transferId: transfer.id, next });
      if (!r.ok) { setFlash({ tone: "error", message: r.message }); return; }
      setFlash({ tone: "ok", message: r.message }); await refresh();
    } finally { setBusyId(null); }
  }

  const FlashIcon = flash?.tone === "ok" ? CheckCircle2 : AlertTriangle;

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input type="text" placeholder="Cari No. Transfer, cabang, barang…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 h-10 text-xs sm:text-sm bg-white/5 border-white/15 dark:bg-black/20" />
          </div>
          <Select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="h-10 text-xs sm:text-sm w-full sm:w-48 bg-white/5 border-white/15 dark:bg-black/20">
            <option value="ALL">Semua Arah Cabang</option>
            <option value="OUTBOUND">Transfer Keluar</option>
            <option value="INBOUND">Transfer Masuk</option>
            {targets.map((t) => (<option key={t.id} value={t.id}>Cabang: {t.name}</option>))}
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="glass" size="sm" onClick={() => void refresh()} disabled={isRefreshing || isDemo} className="h-10 text-slate-900 dark:text-white" title={isDemo ? "Tidak tersedia tanpa backend" : "Muat ulang"}>
            {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            <span className="hidden sm:inline">Muat Ulang</span>
          </Button>
          <Button type="button" onClick={() => setIsCreateModalOpen(true)} className="h-10 w-full sm:w-auto bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-medium shadow-lg shadow-cyan-500/20">
            <Plus className="h-4 w-4 mr-1.5" /> Ajukan Transfer Stok
          </Button>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-1">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button key={tab.value} type="button" onClick={() => setStatusFilter(tab.value)} className={cn("shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition-all duration-200", active ? "bg-cyan-500/20 text-cyan-700 border border-cyan-400/30 dark:bg-cyan-400/15 dark:text-cyan-300 dark:border-cyan-400/20" : "bg-white/5 text-slate-600 border border-white/15 hover:bg-white/10 dark:bg-black/20 dark:text-slate-400 dark:border-white/10 dark:hover:bg-white/5")}>
              {tab.value === "ALL" ? (<span className="flex items-center gap-1.5"><Filter className="h-3 w-3" />{tab.label}</span>) : tab.label}
            </button>
          );
        })}
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
        {([
          { label: "Menunggu Keputusan", value: stats.awaitingDecision, hint: "butuh persetujuan manager", Icon: Send },
          { label: "Dalam Perjalanan", value: stats.inTransit, hint: "stok keluar dari cabang asal", Icon: Truck },
          { label: "Unit di Jalan", value: stats.inTransitUnits, hint: "total barang transit", Icon: ArrowRightLeft },
          { label: "Kiriman Masuk", value: stats.inbound, hint: "menuju cabang ini", Icon: PackageCheck },
        ] as const).map((kpi) => (
          <div key={kpi.label} className="glass-card space-y-1.5 sm:space-y-2 p-3 sm:p-4">
            <span className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl border border-white/20 bg-white/10">
              <kpi.Icon className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />
            </span>
            <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400 font-semibold">{kpi.label}</p>
            <p className="text-base sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white">{kpi.value}</p>
            <p className="text-[10px] sm:text-[11px] text-slate-500 truncate">{kpi.hint}</p>
          </div>
        ))}
      </section>

      {/* Flash */}
      {flash ? (
        <div className={cn("glass-card flex items-start gap-3 border p-3 text-xs sm:text-sm", FLASH_STYLES[flash.tone])}>
          <FlashIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1 leading-relaxed">{flash.message}</p>
          <Button type="button" variant="ghost" size="sm" onClick={() => setFlash(null)}>Tutup</Button>
        </div>
      ) : null}

      {/* Transfer List */}
      <section className="glass-card space-y-3 p-3.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">Daftar Transfer Stok Antar-Cabang</h2>
          </div>
          <Badge variant="glass">{filteredTransfers.length} dokumen</Badge>
        </div>

        {filteredTransfers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/25 py-12 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
            <ArrowRightLeft className="mx-auto h-8 w-8 opacity-40 mb-2" />
            <p>Tidak ada transfer stok yang sesuai dengan filter.</p>
          </div>
        ) : (
          <>
            {/* MOBILE */}
            <div className="flex flex-col gap-3 sm:hidden">
              {filteredTransfers.map((tf) => {
                const meta = TRANSFER_STATUS_META[tf.status];
                const action = nextTransferAction(tf.status);
                const busy = busyId === tf.id;
                const inbound = tf.targetBranchId === sourceBranchId;
                const units = tf.lines.reduce((s, l) => s + l.quantity, 0);
                return (
                  <article key={`m-${tf.id}`} className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-3.5 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">{tf.transferNumber}</p>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={inbound ? "cyan" : "glass"} className="text-[10px]">{inbound ? "Masuk" : "Keluar"}</Badge>
                        <Badge variant={meta.variant} className="text-[10px]">{meta.label}</Badge>
                      </div>
                    </div>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-300"><span>Asal:</span><span className="font-medium text-slate-900 dark:text-white">{branchNameById.get(tf.sourceBranchId) ?? tf.sourceBranchName}</span></div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-300"><span>Tujuan:</span><span className="font-medium text-slate-900 dark:text-white">{branchNameById.get(tf.targetBranchId) ?? tf.targetBranchName}</span></div>
                      <div className="flex justify-between text-slate-500 text-[11px] pt-1"><span>Items / Unit:</span><span className="font-semibold text-cyan-600 dark:text-cyan-400">{tf.lines.length} jenis ({units} unit)</span></div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 p-2 space-y-1">
                      {tf.lines.slice(0, 2).map((l, i) => (<div key={i} className="flex justify-between text-[11px]"><span className="truncate text-slate-600 dark:text-slate-400 max-w-[180px]">{l.productName}</span><span className="font-mono font-medium text-slate-800 dark:text-slate-200">{l.quantity} unit</span></div>))}
                      {tf.lines.length > 2 ? <p className="text-[10px] text-slate-400 text-center pt-0.5">+{tf.lines.length - 2} lainnya</p> : null}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-white/10">
                      <div className="flex items-center gap-1">
                        <Button type="button" variant="glass" size="sm" onClick={() => setDetailTransfer(tf)} className="h-8 text-[11px] px-2.5"><Eye className="h-3.5 w-3.5 mr-1" /> Detail</Button>
                        <Button type="button" variant="glass" size="sm" onClick={() => setSuratJalanTransfer(tf)} className="h-8 text-[11px] px-2.5 text-slate-800 dark:text-slate-200"><Printer className="h-3.5 w-3.5 mr-1" /> Surat Jalan</Button>
                      </div>
                      <div className="flex items-center gap-1">
                        {action ? (<Button type="button" size="sm" disabled={busy} onClick={() => handleTransition(tf, action.next)} className="h-8 text-[11px] px-3 bg-cyan-600 hover:bg-cyan-700 text-white font-medium">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : action.label}</Button>) : null}
                        {canRejectTransfer(tf.status) ? (<Button type="button" variant="glass" size="sm" disabled={busy} onClick={() => handleTransition(tf, "REJECTED")} className="h-8 text-[11px] px-2.5 text-red-600 dark:text-red-400 hover:bg-red-500/10"><XCircle className="h-3.5 w-3.5" /></Button>) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* DESKTOP */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-slate-500 dark:text-slate-400 font-semibold">
                    <th className="px-3 py-3">No. Transfer</th>
                    <th className="px-3 py-3">Cabang Asal</th>
                    <th className="px-3 py-3">Cabang Tujuan</th>
                    <th className="px-3 py-3">Barang &amp; Unit</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Tanggal</th>
                    <th className="px-3 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredTransfers.map((tf) => {
                    const meta = TRANSFER_STATUS_META[tf.status];
                    const action = nextTransferAction(tf.status);
                    const busy = busyId === tf.id;
                    const inbound = tf.targetBranchId === sourceBranchId;
                    const units = tf.lines.reduce((s, l) => s + l.quantity, 0);
                    return (
                      <tr key={`d-${tf.id}`} className="group hover:bg-white/5 transition-colors">
                        <td className="px-3 py-3 font-mono font-bold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-1.5">{tf.transferNumber}<Badge variant={inbound ? "cyan" : "glass"} className="text-[9px] px-1.5 py-0">{inbound ? "Masuk" : "Keluar"}</Badge></div>
                        </td>
                        <td className="px-3 py-3 text-slate-700 dark:text-slate-300 font-medium">{branchNameById.get(tf.sourceBranchId) ?? tf.sourceBranchName}</td>
                        <td className="px-3 py-3 text-slate-700 dark:text-slate-300 font-medium">{branchNameById.get(tf.targetBranchId) ?? tf.targetBranchName}</td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-900 dark:text-white">{tf.lines.length} jenis ({units} unit)</p>
                          <p className="text-[10px] text-slate-500 truncate max-w-[200px]">{tf.lines.map((l) => `${l.productName} (${l.quantity})`).join(", ")}</p>
                        </td>
                        <td className="px-3 py-3"><Badge variant={meta.variant}>{meta.label}</Badge></td>
                        <td className="px-3 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{formatDate(tf.createdAt)}</td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button type="button" variant="glass" size="sm" onClick={() => setDetailTransfer(tf)} className="h-8 px-2.5 text-xs"><Eye className="h-3.5 w-3.5 mr-1" /> Detail</Button>
                            <Button type="button" variant="glass" size="sm" onClick={() => setSuratJalanTransfer(tf)} className="h-8 px-2.5 text-xs text-slate-800 dark:text-slate-200"><Printer className="h-3.5 w-3.5 mr-1" /> Surat Jalan</Button>
                            {action ? (<Button type="button" size="sm" disabled={busy} onClick={() => handleTransition(tf, action.next)} className="h-8 px-3 text-xs bg-cyan-600 hover:bg-cyan-700 text-white font-medium">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : action.label}</Button>) : null}
                            {canRejectTransfer(tf.status) ? (<Button type="button" variant="glass" size="sm" disabled={busy} onClick={() => handleTransition(tf, "REJECTED")} className="h-8 px-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-500/10"><XCircle className="h-3.5 w-3.5" /></Button>) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Create Transfer Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="w-[92vw] max-w-2xl rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <ArrowRightLeft className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-600 dark:text-cyan-300" />
              Form Permohonan Transfer Stok
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">Pilih cabang tujuan dan item. Stok terdebit saat status Shipped.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="modal-trf-target" className="text-xs font-semibold">Cabang Tujuan</Label>
                <Select id="modal-trf-target" value={targetBranchId} onChange={(e) => setTargetBranchId(e.target.value)} className="h-10 text-xs bg-white/5 border-white/15 dark:bg-black/20">
                  <option value="">Pilih cabang tujuan…</option>
                  {targets.map((t) => (<option key={t.id} value={t.id}>{t.name} · {t.city}</option>))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="modal-trf-notes" className="text-xs font-semibold">Catatan (opsional)</Label>
                <Textarea id="modal-trf-notes" value={notes} maxLength={NOTES_LIMIT} onChange={(e) => setNotes(e.target.value)} placeholder="Contoh: Restok pomade untuk event." className="min-h-[40px] text-xs bg-white/5 border-white/15 dark:bg-black/20" />
              </div>
            </div>
            <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-3.5 dark:border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Tambah Barang</p>
              <div className="grid gap-2 sm:grid-cols-[1.6fr_1fr_auto]">
                <Select value={productId} onChange={(e) => setProductId(e.target.value)} className="h-10 text-xs bg-white/5 border-white/15 dark:bg-black/20">
                  <option value="">Pilih barang dari gudang asal…</option>
                  {inventory.filter((l) => l.productType !== "SERVICE").map((l) => (<option key={l.productId} value={l.productId}>{l.productName} ({l.sku}) · Stok: {l.stockQty}</option>))}
                </Select>
                <div className="flex items-center gap-2">
                  <Input value={quantity} onChange={(e) => setQuantity(e.target.value)} inputMode="numeric" placeholder="Jumlah" className="h-10 text-xs bg-white/5 border-white/15 dark:bg-black/20" />
                  <div className="h-10 flex items-center px-2.5 rounded-xl border border-white/15 bg-white/5 text-[11px] text-slate-400 whitespace-nowrap">{selectedProduct ? `Tersedia: ${selectedProduct.stockQty}` : "--"}</div>
                </div>
                <Button type="button" variant="glass" onClick={addLine} className="h-10 text-xs bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30"><Plus className="h-4 w-4 mr-1" /> Tambah</Button>
              </div>
              {lines.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/20 py-4 text-center text-xs text-slate-500">Belum ada item ditambahkan.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {lines.map((line) => (
                    <div key={line.productId} className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/5 p-2.5 text-xs">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900 dark:text-white">{line.productName} <span className="text-[10px] font-mono text-slate-400">({line.sku})</span></p>
                        <p className="text-[11px] text-cyan-600 dark:text-cyan-400 font-semibold">{line.quantity} unit <span className="text-[10px] text-slate-400 font-normal">(Max: {line.availableQty})</span></p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setLines((c) => c.filter((i) => i.productId !== line.productId))} className="h-7 w-7 p-0 text-red-500 hover:text-red-600 hover:bg-red-500/10"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {error ? (<p className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 p-2.5 text-xs text-red-700 dark:text-red-200"><AlertTriangle className="h-4 w-4 shrink-0" />{error}</p>) : null}
            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button type="button" variant="ghost" onClick={() => setIsCreateModalOpen(false)}>Batal</Button>
              <Button type="submit" disabled={isSubmitting || lines.length === 0} className="bg-cyan-600 hover:bg-cyan-700 text-white font-medium">
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                Kirim Pengajuan Transfer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Detail Transfer Modal */}
      <Dialog open={!!detailTransfer} onOpenChange={(open) => !open && setDetailTransfer(null)}>
        {detailTransfer ? (
          <DialogContent className="w-[92vw] max-w-2xl rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <DialogTitle className="font-mono text-base sm:text-lg text-slate-900 dark:text-white">{detailTransfer.transferNumber}</DialogTitle>
                  <DialogDescription className="text-xs text-slate-500">Detail Pengajuan Transfer Stok</DialogDescription>
                </div>
                <Badge variant={TRANSFER_STATUS_META[detailTransfer.status].variant}>{TRANSFER_STATUS_META[detailTransfer.status].label}</Badge>
              </div>
            </DialogHeader>
            <div className="space-y-4 text-xs pt-2">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/15 bg-white/5 p-3">
                <div><span className="text-slate-400 block text-[10px] uppercase font-semibold">Cabang Asal</span><span className="font-semibold text-slate-900 dark:text-white text-sm">{branchNameById.get(detailTransfer.sourceBranchId) ?? detailTransfer.sourceBranchName}</span></div>
                <div><span className="text-slate-400 block text-[10px] uppercase font-semibold">Cabang Tujuan</span><span className="font-semibold text-slate-900 dark:text-white text-sm">{branchNameById.get(detailTransfer.targetBranchId) ?? detailTransfer.targetBranchName}</span></div>
              </div>
              <div className="space-y-1.5">
                <span className="text-slate-400 text-[10px] uppercase font-semibold">Riwayat Waktu</span>
                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2"><p className="text-slate-400 text-[10px]">Diajukan</p><p className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">{formatDate(detailTransfer.createdAt)}</p></div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2"><p className="text-slate-400 text-[10px]">Dikirim</p><p className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">{detailTransfer.shippedAt ? formatDate(detailTransfer.shippedAt) : "--"}</p></div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2"><p className="text-slate-400 text-[10px]">Diterima</p><p className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">{detailTransfer.receivedAt ? formatDate(detailTransfer.receivedAt) : "--"}</p></div>
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-slate-400 text-[10px] uppercase font-semibold">Daftar Barang</span>
                <div className="rounded-xl border border-white/15 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead><tr className="border-b border-white/10 bg-white/5 font-semibold text-slate-500"><th className="p-2.5">Nama Barang</th><th className="p-2.5">SKU</th><th className="p-2.5 text-right">Jumlah</th></tr></thead>
                    <tbody className="divide-y divide-white/10">
                      {detailTransfer.lines.map((l, i) => (<tr key={i}><td className="p-2.5 font-medium text-slate-900 dark:text-white">{l.productName}</td><td className="p-2.5 font-mono text-slate-400 text-[11px]">{l.sku}</td><td className="p-2.5 text-right font-bold text-cyan-600 dark:text-cyan-400">{l.quantity} unit</td></tr>))}
                    </tbody>
                  </table>
                </div>
              </div>
              {detailTransfer.notes ? (<div className="space-y-1"><span className="text-slate-400 text-[10px] uppercase font-semibold">Catatan</span><p className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-700 dark:text-slate-300 italic">&quot;{detailTransfer.notes}&quot;</p></div>) : null}
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="glass" onClick={() => { setSuratJalanTransfer(detailTransfer); setDetailTransfer(null); }}><Printer className="h-4 w-4 mr-1.5" /> Cetak Surat Jalan</Button>
              <Button type="button" variant="ghost" onClick={() => setDetailTransfer(null)}>Tutup</Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>

      {/* Surat Jalan Modal */}
      <Dialog open={!!suratJalanTransfer} onOpenChange={(open) => !open && setSuratJalanTransfer(null)}>
        {suratJalanTransfer ? (
          <DialogContent className="w-[92vw] max-w-xl rounded-2xl p-4 sm:p-6 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div id="printable-surat-jalan" className="space-y-4">
              <div className="flex justify-between items-start border-b-2 border-slate-900 dark:border-white pb-3">
                <div>
                  <h2 className="text-lg font-bold tracking-tight uppercase text-slate-900 dark:text-white">Surat Jalan Transfer Stok</h2>
                  <p className="text-xs font-mono text-slate-500">No. {suratJalanTransfer.transferNumber}</p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-bold text-cyan-600 dark:text-cyan-400">BARBERX ERP</p>
                  <p className="text-slate-500 text-[10px]">{formatDate(new Date().toISOString())}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50 dark:bg-slate-900/50">
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Pengirim (Cabang Asal)</span><p className="font-bold text-slate-900 dark:text-white text-sm">{branchNameById.get(suratJalanTransfer.sourceBranchId) ?? suratJalanTransfer.sourceBranchName}</p></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Penerima (Cabang Tujuan)</span><p className="font-bold text-slate-900 dark:text-white text-sm">{branchNameById.get(suratJalanTransfer.targetBranchId) ?? suratJalanTransfer.targetBranchName}</p></div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Rincian Barang:</p>
                <table className="w-full text-left text-xs border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"><tr><th className="p-2">No</th><th className="p-2">Nama Barang</th><th className="p-2">SKU</th><th className="p-2 text-right">Qty</th></tr></thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {suratJalanTransfer.lines.map((l, idx) => (<tr key={idx}><td className="p-2 text-slate-400">{idx + 1}</td><td className="p-2 font-medium">{l.productName}</td><td className="p-2 font-mono text-slate-500 text-[11px]">{l.sku}</td><td className="p-2 text-right font-bold">{l.quantity} unit</td></tr>))}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-6 text-center text-[10px] text-slate-500">
                <div><p className="mb-10">Pengirim</p><p className="font-semibold text-slate-800 dark:text-slate-200 border-t border-slate-300 dark:border-slate-700 pt-1">( .................... )</p></div>
                <div><p className="mb-10">Driver / Kurir</p><p className="font-semibold text-slate-800 dark:text-slate-200 border-t border-slate-300 dark:border-slate-700 pt-1">( .................... )</p></div>
                <div><p className="mb-10">Penerima</p><p className="font-semibold text-slate-800 dark:text-slate-200 border-t border-slate-300 dark:border-slate-700 pt-1">( .................... )</p></div>
              </div>
            </div>
            <DialogFooter className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="ghost" onClick={() => setSuratJalanTransfer(null)}>Tutup</Button>
              <Button type="button" onClick={() => window.print()} className="bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-medium"><Printer className="h-4 w-4 mr-1.5" /> Cetak Sekarang</Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>

      {/* Supervisor PIN Modal */}
      <SupervisorPinModal
        open={pinModalOpen}
        onOpenChange={setPinModalOpen}
        actionId="stock_transfer_approve"
        actionLabel={
          pendingTransfer && pendingNextStatus
            ? `Otorisasi ${nextTransferAction(pendingTransfer.status)?.label ?? pendingNextStatus} Transfer ${pendingTransfer.transferNumber}`
            : "Otorisasi Transfer Stok"
        }
        onAuthorized={() => {
          if (pendingTransfer && pendingNextStatus) {
            void executeTransition(pendingTransfer, pendingNextStatus);
            setPendingTransfer(null);
            setPendingNextStatus(null);
          }
        }}
      />
    </div>
  );
}
