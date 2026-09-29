"use client";

import { useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  CircleAlert,
  Repeat2,
  Stethoscope,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLeaveRequests } from "@/lib/hrm/hooks";
import {
  dayKeyFromNow,
  formatDateKey,
  humanizeLeaveStatus,
  humanizeLeaveType,
} from "@/lib/hrm/period";
import { enqueueLeaveRequest } from "@/lib/hrm/repository";
import type { LeaveRequestType, LocalLeaveRequest } from "@/lib/hrm/types";
import { newOfflineGuid } from "@/lib/pos/dexie/db";

interface LeaveRequestPanelProps {
  userId: string;
  branchId: string;
  /** Colleagues a shift can be swapped with. */
  teammates: { id: string; name: string }[];
  /** Parent-owned sync hook, so this panel does not start its own loop. */
  onQueued: () => void;
}

const REASON_LIMIT = 400;

const STATUS_VARIANT = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  CANCELLED: "glass",
} as const;

/**
 * Self-service leave and shift-swap requests.
 *
 * Queued on the device and replayed by the HRM sync engine, which is what lets
 * a barber file a request from the back room. `swap_with_user_id` is only sent
 * for a SHIFT_SWAP, because a plain leave request has nobody to trade with —
 * the database column is nullable for exactly that reason.
 */
export function LeaveRequestPanel({
  userId,
  branchId,
  teammates,
  onQueued,
}: LeaveRequestPanelProps) {
  const requests = useLeaveRequests(userId);

  const [requestType, setRequestType] = useState<LeaveRequestType>("LEAVE");
  const [startDate, setStartDate] = useState(dayKeyFromNow(1));
  const [endDate, setEndDate] = useState(dayKeyFromNow(1));
  const [reason, setReason] = useState("");
  const [swapWithUserId, setSwapWithUserId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const today = dayKeyFromNow(0);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(null);

    const trimmedReason = reason.trim();

    if (!startDate || !endDate) {
      setError("Tanggal mulai dan selesai wajib diisi.");
      return;
    }

    if (endDate < startDate) {
      setError("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }

    if (startDate < today) {
      setError("Pengajuan tidak dapat dibuat untuk tanggal yang sudah lewat.");
      return;
    }

    if (trimmedReason.length < 5) {
      setError("Alasan minimal 5 karakter agar manager dapat menilai.");
      return;
    }

    const swapWith =
      requestType === "SHIFT_SWAP"
        ? teammates.find((mate) => mate.id === swapWithUserId) ?? null
        : null;

    if (requestType === "SHIFT_SWAP" && !swapWith) {
      setError("Pilih rekan yang akan menukar shift dengan Anda.");
      return;
    }

    const request: LocalLeaveRequest = {
      offlineGuid: newOfflineGuid(),
      userId,
      branchId,
      requestType,
      startDate,
      endDate,
      reason: trimmedReason,
      swapWithUserId: swapWith?.id ?? null,
      swapWithName: swapWith?.name ?? null,
      status: "PENDING",
      synced: 0,
      syncAttempts: 0,
      syncError: null,
      createdAt: new Date().toISOString(),
    };

    setIsSaving(true);

    try {
      await enqueueLeaveRequest(request);

      setSaved(
        `${humanizeLeaveType(requestType)} ${formatDateKey(startDate)}${
          endDate !== startDate ? ` – ${formatDateKey(endDate)}` : ""
        } tersimpan dan menunggu persetujuan manager.`,
      );
      setReason("");
      setSwapWithUserId("");
      onQueued();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? `Gagal menyimpan pengajuan: ${cause.message}`
          : "Gagal menyimpan pengajuan di perangkat.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <CalendarPlus className="h-4 w-4 text-cyan-300" />
            Pengajuan Cuti &amp; Tukar Shift
          </h3>
          <Badge variant="glass">Tanpa kertas</Badge>
        </div>

        <div className="space-y-2">
          <Label htmlFor="leave-type">Jenis Pengajuan</Label>
          <Select
            id="leave-type"
            value={requestType}
            onChange={(event) =>
              setRequestType(event.target.value as LeaveRequestType)
            }
          >
            <option value="LEAVE">Cuti / Izin</option>
            <option value="SHIFT_SWAP">Tukar Shift</option>
          </Select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="leave-start">Mulai</Label>
            <Input
              id="leave-start"
              type="date"
              value={startDate}
              min={today}
              onChange={(event) => {
                setStartDate(event.target.value);

                if (endDate < event.target.value) {
                  setEndDate(event.target.value);
                }
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="leave-end">Selesai</Label>
            <Input
              id="leave-end"
              type="date"
              value={endDate}
              min={startDate || today}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        </div>

        {requestType === "SHIFT_SWAP" ? (
          <div className="space-y-2">
            <Label htmlFor="leave-swap">Tukar Dengan</Label>
            <Select
              id="leave-swap"
              value={swapWithUserId}
              onChange={(event) => setSwapWithUserId(event.target.value)}
            >
              <option value="">Pilih rekan kerja…</option>
              {teammates.map((mate) => (
                <option key={mate.id} value={mate.id}>
                  {mate.name}
                </option>
              ))}
            </Select>
            {teammates.length === 0 ? (
              <p className="text-[10px] text-amber-300">
                Belum ada rekan satu cabang yang dapat dipilih.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="leave-reason">Alasan</Label>
          <Textarea
            id="leave-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={REASON_LIMIT}
            placeholder="Contoh: kontrol dokter gigi di pagi hari, sudah ada pengganti shift."
            className="min-h-[96px]"
          />
          <p className="text-right text-[10px] text-slate-400">
            {reason.length}/{REASON_LIMIT}
          </p>
        </div>

        {error ? (
          <p className="flex items-start gap-2 rounded-2xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px] leading-relaxed text-red-200">
            <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        ) : null}

        {saved ? (
          <p className="flex items-start gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[11px] leading-relaxed text-emerald-100">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {saved}
          </p>
        ) : null}

        <Button type="submit" size="lg" disabled={isSaving} className="h-12 w-full rounded-xl text-base font-semibold shadow-md active:scale-95 transition-all gap-2">
          {requestType === "SHIFT_SWAP" ? (
            <Repeat2 className="h-4 w-4" />
          ) : (
            <Stethoscope className="h-4 w-4" />
          )}
          Kirim Pengajuan
        </Button>
      </form>

      {/* ── My requests ──────────────────────────────────────────────────── */}
      <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <CalendarPlus className="h-4 w-4 text-cyan-300" />
            Riwayat Pengajuan
          </h3>
          <Badge variant="glass">{requests.length} pengajuan</Badge>
        </div>

        {requests.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/20 py-8 text-center text-xs text-slate-400">
            Belum ada pengajuan cuti atau tukar shift.
          </p>
        ) : (
          <div className="space-y-2">
            {requests.map((request) => (
              <article
                key={request.offlineGuid}
                className="space-y-1.5 rounded-2xl border bg-card p-3 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={request.requestType === "LEAVE" ? "cyan" : "glass"}>
                    {request.requestType === "LEAVE" ? (
                      <Stethoscope className="h-3 w-3" />
                    ) : (
                      <Repeat2 className="h-3 w-3" />
                    )}
                    {humanizeLeaveType(request.requestType)}
                  </Badge>
                  <Badge variant={STATUS_VARIANT[request.status]}>
                    {humanizeLeaveStatus(request.status)}
                  </Badge>
                  {request.synced === 1 ? (
                    <Badge variant="glass">Terkirim</Badge>
                  ) : (
                    <Badge variant="warning">Di perangkat</Badge>
                  )}
                </div>

                <p className="text-xs font-semibold tabular-nums text-white">
                  {formatDateKey(request.startDate)}
                  {request.endDate !== request.startDate
                    ? ` – ${formatDateKey(request.endDate)}`
                    : ""}
                  {request.swapWithName ? ` · tukar dengan ${request.swapWithName}` : ""}
                </p>

                <p className="text-xs leading-relaxed text-slate-300">
                  {request.reason}
                </p>

                {request.syncError ? (
                  <p className="text-[10px] leading-relaxed text-amber-300">
                    Sinkronisasi tertunda: {request.syncError}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        )}

        <p className="text-[11px] leading-relaxed text-slate-400">
          Pengajuan berstatus <strong className="font-semibold">Menunggu</strong>{" "}
          dapat disetujui atau ditolak oleh Branch Manager melalui modul HRM.
          Keputusan tercatat di audit log.
        </p>
      </section>
    </div>
  );
}
