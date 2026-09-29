"use client";

import { useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Scissors,
  UserRound,
  BookOpenText,
} from "lucide-react";

import { PhotoCapture } from "@/components/media/photo-capture";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useHaircutNotes } from "@/lib/hrm/hooks";
import { formatClockTime } from "@/lib/hrm/period";
import { enqueueHaircutNote } from "@/lib/hrm/repository";
import type { LocalHaircutNote } from "@/lib/hrm/types";
import type { SelfieCapture } from "@/lib/hrm/selfie";
import { newOfflineGuid } from "@/lib/pos/dexie/db";
import { formatDate } from "@/lib/utils";

interface HaircutNotesPanelProps {
  barberId: string;
  barberName: string;
  /** Parent-owned sync hook, so this panel does not start its own loop. */
  onQueued: () => void;
}

const NOTES_LIMIT = 600;

/**
 * Local part of a phone number, normalised to the `62…` form the `customers`
 * table is keyed on. A repeat client typed as `0812…` and as `+62 812…` must
 * resolve to the same customer record, or the haircut history fragments.
 */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");

  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;

  return digits;
}

function isValidPhone(normalized: string): boolean {
  return normalized.length >= 10 && normalized.length <= 15;
}

/**
 * Customer haircut notes — the "recipe" for a regular's cut, plus a photo of
 * the result.
 *
 * Written to Dexie first, so the barber can save a note mid-appointment with no
 * signal and it still lands in the customer's history later. The phone number is
 * the identity: the sync engine reuses an existing `customers` row when one
 * already matches, which is what makes this a subscription history rather than
 * a pile of loose notes.
 */
export function HaircutNotesPanel({
  barberId,
  barberName,
  onQueued,
}: HaircutNotesPanelProps) {
  const notes = useHaircutNotes(barberId);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [noteText, setNoteText] = useState("");
  const [photo, setPhoto] = useState<SelfieCapture | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(null);

    const name = customerName.trim();
    const normalizedPhone = normalizePhone(customerPhone);
    const trimmedNote = noteText.trim();

    if (name.length < 2) {
      setError("Nama pelanggan minimal 2 karakter.");
      return;
    }

    if (!isValidPhone(normalizedPhone)) {
      setError("Nomor HP tidak valid. Contoh: 0812 3456 7890.");
      return;
    }

    if (trimmedNote.length < 3) {
      setError("Catatan gaya rambut minimal 3 karakter.");
      return;
    }

    const note: LocalHaircutNote = {
      offlineGuid: newOfflineGuid(),
      barberId,
      barberName,
      customerId: null,
      customerName: name,
      customerPhone: normalizedPhone,
      notes: trimmedNote,
      photoDataUrl: photo?.dataUrl ?? null,
      photoPath: null,
      synced: 0,
      syncAttempts: 0,
      syncError: null,
      createdAt: new Date().toISOString(),
    };

    setIsSaving(true);

    try {
      await enqueueHaircutNote(note);

      setSaved(
        photo
          ? `Catatan ${name} dan foto hasil cukuran tersimpan di perangkat.`
          : `Catatan ${name} tersimpan di perangkat.`,
      );
      setCustomerName("");
      setCustomerPhone("");
      setNoteText("");
      setPhoto(null);
      onQueued();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? `Gagal menyimpan catatan: ${cause.message}`
          : "Gagal menyimpan catatan di perangkat.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-4 rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-6 backdrop-blur-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <BookOpenText className="h-4 w-4 text-cyan-300" />
            Resep Potongan Pelanggan
          </h3>
          <Badge variant="glass">
            <UserRound className="h-3 w-3" />
            Langganan by nomor HP
          </Badge>
        </div>

        <p className="rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] leading-relaxed text-slate-300">
          Nomor HP menjadi identitas pelanggan. Bila nomor sudah pernah
          dicatat, riwayat potongan barber lain otomatis menyatu di satu profil —
          lengkap dengan foto hasil cukuran sebelumnya.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="haircut-name">Nama Pelanggan</Label>
            <Input
              id="haircut-name"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Budi Santoso"
              maxLength={120}
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="haircut-phone">Nomor HP</Label>
            <Input
              id="haircut-phone"
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              placeholder="0812 3456 7890"
              inputMode="tel"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="haircut-notes">Catatan Gaya &amp; Teknik</Label>
          <Textarea
            id="haircut-notes"
            value={noteText}
            onChange={(event) => setNoteText(event.target.value)}
            maxLength={NOTES_LIMIT}
            placeholder="Contoh: fade 2 di samping, sisir ke atas, jangan sentuh bagian belakang yang tipis. Pomade matte."
            className="min-h-[110px]"
          />
          <p className="text-right text-[10px] text-slate-400">
            {noteText.length}/{NOTES_LIMIT}
          </p>
        </div>

        <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
          <PhotoCapture
            capture={photo}
            onCapture={setPhoto}
            disabled={isSaving}
            facingMode="environment"
            label="Foto Hasil Cukuran"
            pendingLabel="Opsional"
            hint="Ambil foto hasil cukuran dengan kamera belakang, atau unggah dari galeri perangkat."
            allowUpload
          />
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

        <Button type="submit" size="lg" disabled={isSaving} className="w-full">
          <Scissors className="h-4 w-4" />
          Simpan Catatan
        </Button>
      </form>

      {/* ── History ──────────────────────────────────────────────────────── */}
      <section className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-6 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <BookOpenText className="h-4 w-4 text-cyan-300" />
            Catatan Tersimpan
          </h3>
          <Badge variant="glass">{notes.length} catatan</Badge>
        </div>

        {notes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/20 py-8 text-center text-xs text-slate-400">
            Belum ada catatan di perangkat ini. Catatan pertama pelanggan
            langganan Anda akan tampil di sini.
          </p>
        ) : (
          <div className="space-y-2">
            {notes.map((note) => (
              <article
                key={note.offlineGuid}
                className="flex gap-3 rounded-2xl border border-white/15 bg-white/5 p-3"
              >
                {note.photoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- locally captured data URL
                  <img
                    src={note.photoDataUrl}
                    alt={`Hasil cukuran ${note.customerName}`}
                    className="h-16 w-16 shrink-0 rounded-xl border border-white/15 object-cover"
                  />
                ) : (
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 text-slate-400">
                    <Scissors className="h-5 w-5" />
                  </span>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-white">
                      {note.customerName}
                    </p>
                    <Badge variant={note.synced === 1 ? "success" : "warning"}>
                      {note.synced === 1 ? "Tersinkron" : "Di perangkat"}
                    </Badge>
                  </div>
                  <p className="text-[11px] tabular-nums text-slate-400">
                    {note.customerPhone} · {formatDate(note.createdAt)}{" "}
                    {formatClockTime(note.createdAt)}
                  </p>
                  <p className="line-clamp-3 text-xs leading-relaxed text-slate-300">
                    {note.notes}
                  </p>
                  {note.syncError ? (
                    <p className="text-[10px] leading-relaxed text-amber-300">
                      Sinkronisasi tertunda: {note.syncError}
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="text-[11px] leading-relaxed text-slate-400">
          Foto permanen disimpan di bucket privat{" "}
          <code className="rounded bg-white/10 px-1 py-0.5">barber-portfolio</code>{" "}
          dengan akses per folder pengunggah; pratinjau di atas dibaca dari
          perangkat Anda.
        </p>
      </section>
    </div>
  );
}
