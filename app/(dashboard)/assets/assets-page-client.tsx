"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Landmark,
  Wrench,
  CalendarClock,
  TrendingDown,
  Plus,
  Calculator,
  DollarSign,
  Package,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { AssetRegister } from "@/components/assets/asset-register";
import { DepreciationPanel } from "@/components/assets/depreciation-panel";
import { MaintenanceCalendar } from "@/components/assets/maintenance-calendar";
import { AssetFormDialog } from "@/components/assets/asset-form-dialog";
import { DEMO_ASSETS } from "@/lib/assets/demo";
import { formatRupiah } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/components/providers/workspace-provider";
import type { Asset } from "@/lib/assets/types";

const fv: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } } };

type Tab = "REGISTER" | "DEPRECIATION" | "MAINTENANCE";

export function AssetsPageClient() {
  const { user } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";

  const [tab, setTab] = useState<Tab>("REGISTER");
  const [selectedAssetForDepr, setSelectedAssetForDepr] = useState<Asset | undefined>(undefined);
  
  const [registerFormOpen, setRegisterFormOpen] = useState(false);
  const [deprModalOpen, setDeprModalOpen] = useState(false);
  const [deprMonth, setDeprMonth] = useState(new Date().toISOString().slice(0, 7));
  const [deprBranch, setDeprBranch] = useState("ALL");
  const [calculating, setCalculating] = useState(false);

  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const totalPurchase = DEMO_ASSETS.reduce((s, a) => s + a.purchasePrice, 0);
  const totalCurrent = DEMO_ASSETS.reduce((s, a) => s + a.currentValue, 0);
  const totalDepr = DEMO_ASSETS.reduce((s, a) => s + a.accumulatedDepreciation, 0);
  const totalUnits = DEMO_ASSETS.length;

  function handleCalcDepreciation() {
    const doCalc = () => {
      setCalculating(true);
      setTimeout(() => {
        setCalculating(false);
        setDeprModalOpen(false);
        toast(`Berhasil menghitung depresiasi bulanan untuk periode ${deprMonth}. Total diproses: ${totalUnits} unit aset.`, "success");
      }, 600);
    };

    if (isSuperAdmin) {
      doCalc();
      return;
    }
    setPendingAction(() => doCalc);
    setPinOpen(true);
  }
  return (
    <>
      <motion.div variants={fv} initial="hidden" animate="show" className="space-y-3 sm:space-y-5">
        {/* Header Halaman & Tombol Utama (Stack Vertikal di HP) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <Landmark className="h-5 w-5 sm:h-6 sm:w-6 text-cyan-600 dark:text-cyan-300" />
              Manajemen Aset & Depresiasi
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Tracking aset fisik per cabang, penyusutan garis lurus bulanan, dan kalender pemeliharaan.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              onClick={() => setDeprModalOpen(true)}
              className="w-full sm:w-auto text-xs font-semibold h-9 flex items-center justify-center gap-1.5 border-white/20 bg-white/5 hover:bg-white/10"
            >
              <Calculator className="h-4 w-4 text-emerald-400" />
              Hitung Depresiasi Bulanan
            </Button>

            <Button
              variant="primary"
              onClick={() => setRegisterFormOpen(true)}
              className="w-full sm:w-auto text-xs font-bold h-9 flex items-center justify-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              + Registrasi Aset Baru
            </Button>
          </div>
        </div>

        {/* Kartu Ringkasan KPI Aset (2 Kolom di HP, 4 Kolom di PC) */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
          <Card className="glass-card p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>Total Perolehan</span>
              <DollarSign className="h-3.5 w-3.5 text-cyan-400" />
            </div>
            <p className="text-sm sm:text-base font-bold tabular-nums text-slate-900 dark:text-white">
              {formatRupiah(totalPurchase)}
            </p>
            <span className="text-[10px] text-slate-500 block">Harga beli perolehan</span>
          </Card>

          <Card className="glass-card p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>Akumulasi Depresiasi</span>
              <TrendingDown className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <p className="text-sm sm:text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {formatRupiah(totalDepr)}
            </p>
            <span className="text-[10px] text-slate-500 block">Total penyusutan terpakai</span>
          </Card>

          <Card className="glass-card p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>Total Nilai Buku</span>
              <Landmark className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <p className="text-sm sm:text-base font-bold tabular-nums text-cyan-600 dark:text-cyan-400">
              {formatRupiah(totalCurrent)}
            </p>
            <span className="text-[10px] text-slate-500 block">Book Value saat ini</span>
          </Card>

          <Card className="glass-card p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>Total Unit Aset</span>
              <Package className="h-3.5 w-3.5 text-purple-400" />
            </div>
            <p className="text-sm sm:text-base font-bold tabular-nums text-slate-900 dark:text-white">
              {totalUnits} Unit
            </p>
            <span className="text-[10px] text-slate-500 block">Terdaftar di sistem</span>
          </Card>
        </div>
        {/* Tab Navigation */}
        <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:px-0">
          {[
            { id: "REGISTER" as Tab, label: "Register Aset", icon: Wrench },
            { id: "DEPRECIATION" as Tab, label: "Jadwal Penyusutan", icon: TrendingDown },
            { id: "MAINTENANCE" as Tab, label: "Kalender Maintenance", icon: CalendarClock },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all shrink-0",
                tab === t.id
                  ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/30"
                  : "glass-button text-slate-700 dark:text-slate-300"
              )}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {tab === "REGISTER" && (
          <AssetRegister
            onOpenDepreciation={(asset) => {
              setSelectedAssetForDepr(asset);
              setTab("DEPRECIATION");
            }}
          />
        )}
        {tab === "DEPRECIATION" && <DepreciationPanel asset={selectedAssetForDepr} />}
        {tab === "MAINTENANCE" && <MaintenanceCalendar />}
      </motion.div>

      {/* Modal Registrasi Aset Baru */}
      <AssetFormDialog open={registerFormOpen} onOpenChange={setRegisterFormOpen} />

      {/* Modal Hitung Depresiasi Bulanan */}
      <Dialog open={deprModalOpen} onOpenChange={setDeprModalOpen}>
        <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-emerald-400">
              <Calculator className="h-5 w-5" /> Proses Depresiasi Bulanan
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <p className="text-slate-400">
              Sistem akan menghitung dan mencatat jurnal penyusutan aset bulanan dengan metode <strong>Garis Lurus (Straight Line)</strong>.
            </p>

            <div className="space-y-1">
              <Label className="text-xs">Periode Bulan</Label>
              <Input
                type="month"
                value={deprMonth}
                onChange={(e) => setDeprMonth(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Cabang Spesifik</Label>
              <Select
                value={deprBranch}
                onChange={(e) => setDeprBranch(e.target.value)}
                className="h-9 text-xs"
              >
                <option value="ALL">Semua Cabang</option>
                <option value="br-sudirman">BarberX Flagship Sudirman</option>
                <option value="br-kemang">BarberX Kemang Village</option>
                <option value="br-dago">BarberX Dago Heritage</option>
                <option value="br-seminyak">BarberX Seminyak Beach</option>
              </Select>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1">
              <span className="text-[10px] text-slate-400 block">Estimasi Jurnal Otomatis:</span>
              <p className="text-xs text-slate-300">
                [Debet] Beban Penyusutan Aset <br />
                [Kredit] Akumulasi Penyusutan Aset
              </p>
            </div>
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <DialogClose asChild>
              <Button variant="ghost" className="w-full sm:w-auto text-xs">
                Batal
              </Button>
            </DialogClose>
            <Button
              variant="primary"
              onClick={handleCalcDepreciation}
              disabled={calculating}
              className="w-full sm:w-auto text-xs font-bold"
            >
              {calculating ? "Memproses..." : "Jalankan Depresiasi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Supervisor PIN Modal */}
      <SupervisorPinModal
        open={pinOpen}
        onOpenChange={setPinOpen}
        actionId="assets_depreciation_run"
        actionLabel="Otorisasi Proses Depresiasi Bulanan"
        onAuthorized={() => {
          pendingAction?.();
          setPendingAction(null);
        }}
      />
    </>
  );
}
