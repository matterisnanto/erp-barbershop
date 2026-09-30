"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Store, Plus, Search, MapPin, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { cn } from "@/lib/utils";
import { branches as seedBranches, type Branch } from "@/lib/mock-data";

import { BranchKpiSummary } from "@/components/settings/branches/branch-kpi-summary";
import { BranchMobileList } from "@/components/settings/branches/branch-mobile-list";
import { BranchDesktopTable } from "@/components/settings/branches/branch-desktop-table";
import { BranchFormDialog } from "@/components/settings/branches/branch-form-dialog";
import { BranchGeofenceDialog } from "@/components/settings/branches/branch-geofence-dialog";
import { BranchMapDialog } from "@/components/settings/branches/branch-map-dialog";
import { BranchDeleteDialog } from "@/components/settings/branches/branch-delete-dialog";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const up = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

const EMPTY_FORM: Omit<Branch, "id"> = {
  code: "CBG-NEW",
  name: "",
  city: "",
  address: "",
  phone: "",
  managerName: "",
  stationsCount: 4,
  latitude: -6.2297,
  longitude: 106.8083,
  radiusMeters: 50,
  openHours: "09.00 \u2013 21.00 WIB",
  rating: 4.8,
  isOpen: true,
  isMaintenance: false,
};

type StatusFilter = "ALL" | "OPEN" | "CLOSED" | "MAINTENANCE";

export function BranchesPageClient() {
  const [list, setList] = useState<Branch[]>(seedBranches);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [geofenceDialogOpen, setGeofenceDialogOpen] = useState(false);
  const [mapDialogOpen, setMapDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [form, setForm] = useState<Omit<Branch, "id">>(EMPTY_FORM);
  const [delTarget, setDelTarget] = useState<Branch | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    label: string;
    execute: () => void;
  } | null>(null);

  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const requestPinAuth = (actionId: string, actionLabel: string, execute: () => void) => {
    setPendingAction({ id: actionId, label: actionLabel, execute });
    setPinModalOpen(true);
  };

  const filtered = list.filter((b) => {
    const query = search.toLowerCase();
    const q =
      b.name.toLowerCase().includes(query) ||
      b.city.toLowerCase().includes(query) ||
      b.address.toLowerCase().includes(query) ||
      (b.code && b.code.toLowerCase().includes(query)) ||
      (b.managerName && b.managerName.toLowerCase().includes(query));
    if (!q) return false;
    if (statusFilter === "OPEN") return b.isOpen && !b.isMaintenance;
    if (statusFilter === "CLOSED") return !b.isOpen && !b.isMaintenance;
    if (statusFilter === "MAINTENANCE") return b.isMaintenance;
    return true;
  });

  const openAdd = () => {
    setEditId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (b: Branch) => {
    setEditId(b.id);
    setSelectedBranch(b);
    setForm({
      code: b.code || `CBG-${b.city.slice(0, 3).toUpperCase()}01`,
      name: b.name,
      city: b.city,
      address: b.address,
      phone: b.phone,
      managerName: b.managerName || "Store Manager",
      stationsCount: b.stationsCount || 5,
      latitude: b.latitude,
      longitude: b.longitude,
      radiusMeters: b.radiusMeters,
      openHours: b.openHours,
      rating: b.rating,
      isOpen: b.isOpen,
      isMaintenance: b.isMaintenance || false,
    });
    setDialogOpen(true);
  };

  const openGeofenceModal = (b: Branch) => {
    setSelectedBranch(b);
    setForm({
      code: b.code || "",
      name: b.name,
      city: b.city,
      address: b.address,
      phone: b.phone,
      managerName: b.managerName || "",
      stationsCount: b.stationsCount || 5,
      latitude: b.latitude,
      longitude: b.longitude,
      radiusMeters: b.radiusMeters,
      openHours: b.openHours,
      rating: b.rating,
      isOpen: b.isOpen,
      isMaintenance: b.isMaintenance || false,
    });
    setGeofenceDialogOpen(true);
  };


  const handleSaveWithPin = () => {
    if (!form.name.trim() || !form.address.trim()) {
      showToast("Nama cabang & alamat lengkap wajib diisi", "error");
      return;
    }
    const actionLabel = editId ? `Update Data Cabang "${form.name}"` : `Tambah Cabang Baru "${form.name}"`;
    requestPinAuth("BRANCH_EDIT", actionLabel, () => {
      if (editId) {
        setList((prev) => prev.map((b) => (b.id === editId ? { ...b, ...form } : b)));
        showToast(`Cabang "${form.name}" berhasil diperbarui`);
      } else {
        const id = "br-" + Date.now().toString(36);
        setList((prev) => [...prev, { id, ...form }]);
        showToast(`Cabang Baru "${form.name}" berhasil ditambahkan`);
      }
      setDialogOpen(false);
    });
  };

  const handleGeofenceSaveWithPin = () => {
    if (!selectedBranch) return;
    requestPinAuth("GEOFENCE_EDIT", `Atur Geofence GPS "${selectedBranch.name}"`, () => {
      setList((prev) =>
        prev.map((b) =>
          b.id === selectedBranch.id
            ? { ...b, latitude: form.latitude, longitude: form.longitude, radiusMeters: form.radiusMeters }
            : b
        )
      );
      showToast(`Geofence GPS "${selectedBranch.name}" (${form.radiusMeters}m) diperbarui`);
      setGeofenceDialogOpen(false);
    });
  };

  const handleToggleStatusWithPin = (b: Branch) => {
    const newStatus = !b.isOpen;
    const actionLabel = `${newStatus ? "Buka" : "Tutup"} Status Operasional "${b.name}"`;
    requestPinAuth("BRANCH_STATUS_TOGGLE", actionLabel, () => {
      setList((prev) => prev.map((item) => (item.id === b.id ? { ...item, isOpen: newStatus } : item)));
      showToast(`Status cabang "${b.name}" diubah menjadi ${newStatus ? "BUKA" : "TUTUP"}`);
    });
  };

  const handleDeleteWithPin = () => {
    if (!delTarget) return;
    const name = delTarget.name;
    requestPinAuth("BRANCH_DELETE", `Hapus Data Cabang "${name}"`, () => {
      setList((prev) => prev.filter((b) => b.id !== delTarget.id));
      setDelTarget(null);
      showToast(`Cabang "${name}" berhasil dihapus`);
    });
  };

  const setField = (key: string, val: unknown) => setForm((f) => ({ ...f, [key]: val }));

  const handleGetCurrentGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setForm((f) => ({
            ...f,
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
          }));
          showToast("Koordinat GPS lokasi Anda saat ini telah diambil");
        },
        () => {
          showToast("Gagal mengambil GPS. Pastikan izin lokasi aktif", "error");
        }
      );
    } else {
      showToast("Browser tidak mendukung geolokasi GPS", "error");
    }
  };

  const openMapModal = (b: Branch) => {
    setSelectedBranch(b);
    setMapDialogOpen(true);
  };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-4 sm:space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-[9999] rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-2xl backdrop-blur-md transition-all flex items-center gap-2",
            toast.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-950 dark:text-emerald-200"
              : "border-red-500/30 bg-red-500/15 text-red-950 dark:text-red-200"
          )}
        >
          {toast.type === "success" ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> : <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <motion.div variants={up} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Store className="h-6 w-6 text-cyan-500 shrink-0" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Manajemen Cabang & Outlet
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Kelola profil cabang, GPS geofencing, dan status operasional
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            onClick={() => { if (list.length > 0) openMapModal(list[0]); }}
            className="w-full sm:w-auto glass-button text-xs sm:text-sm justify-center"
          >
            <MapPin className="mr-1.5 h-4 w-4 text-cyan-500 shrink-0" />
            Peta Lokasi
          </Button>
          <Button
            onClick={openAdd}
            className="w-full sm:w-auto bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-semibold shadow-md shadow-cyan-500/20 text-xs sm:text-sm justify-center"
          >
            <Plus className="mr-1.5 h-4 w-4 shrink-0" />
            + Tambah Cabang
          </Button>
        </div>
      </motion.div>

      {/* KPI */}
      <motion.div variants={up}>
        <BranchKpiSummary list={list} />
      </motion.div>

      {/* Search + Filter */}
      <motion.div variants={up} className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Cari nama cabang, kota, kode CBG..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white/5 dark:bg-black/20 border-white/20 rounded-xl text-xs sm:text-sm h-10 w-full"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0 shrink-0 w-full sm:w-auto">
          {([
            ["ALL", "Semua"],
            ["OPEN", "Aktif"],
            ["CLOSED", "Tutup"],
            ["MAINTENANCE", "Maintenance"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setStatusFilter(id)}
              className={cn(
                "px-3 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap border shrink-0 flex-1 sm:flex-none text-center",
                statusFilter === id
                  ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-500/40 font-semibold"
                  : "bg-white/5 text-slate-600 dark:text-slate-400 border-white/10 hover:bg-white/10"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Mobile View */}
      <motion.div variants={up}>
        <BranchMobileList
          filtered={filtered}
          onOpenMap={openMapModal}
          onOpenEdit={openEdit}
          onToggleStatus={handleToggleStatusWithPin}
          onOpenGeofence={openGeofenceModal}
        />
      </motion.div>

      {/* Desktop View */}
      <motion.div variants={up}>
        <BranchDesktopTable
          filtered={filtered}
          onOpenGeofence={openGeofenceModal}
          onOpenEdit={openEdit}
          onDelete={(b) => setDelTarget(b)}
        />
      </motion.div>

      {/* Dialogs */}
      <BranchFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editId={editId}
        form={form}
        setField={setField}
        onSave={handleSaveWithPin}
        onGetGPS={handleGetCurrentGPS}
      />
      <BranchGeofenceDialog
        open={geofenceDialogOpen}
        onOpenChange={setGeofenceDialogOpen}
        selectedBranch={selectedBranch}
        form={form}
        setField={setField}
        onSave={handleGeofenceSaveWithPin}
        onGetGPS={handleGetCurrentGPS}
      />
      <BranchMapDialog
        open={mapDialogOpen}
        onOpenChange={setMapDialogOpen}
        selectedBranch={selectedBranch}
      />
      <BranchDeleteDialog
        delTarget={delTarget}
        onOpenChange={(o) => { if (!o) setDelTarget(null); }}
        onDeleteWithPin={handleDeleteWithPin}
      />

      {/* PIN Auth */}
      {pendingAction && (
        <SupervisorPinModal
          open={pinModalOpen}
          onOpenChange={setPinModalOpen}
          actionId={pendingAction.id}
          actionLabel={pendingAction.label}
          onAuthorized={() => {
            setPinModalOpen(false);
            if (pendingAction) {
              pendingAction.execute();
              setPendingAction(null);
            }
          }}
        />
      )}
    </motion.div>
  );
}

