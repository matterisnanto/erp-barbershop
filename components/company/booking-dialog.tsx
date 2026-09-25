"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { motion } from "framer-motion";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Scissors,
  UserRound,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  barbers,
  bookingTimeSlots,
  branches,
  services,
} from "@/lib/mock-data";
import { cn, formatRupiah } from "@/lib/utils";

interface BookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Public online booking modal: branch, service, barber, date and time slot. */
export function BookingDialog({ open, onOpenChange }: BookingDialogProps) {
  const [branchId, setBranchId] = useState(branches[0].id);
  const [serviceId, setServiceId] = useState(services[0].id);
  const [barberId, setBarberId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const selectedBranch =
    branches.find((branch) => branch.id === branchId) ?? branches[0];
  const selectedService =
    services.find((service) => service.id === serviceId) ?? services[0];
  const branchBarbers = barbers.filter((barber) => barber.branchId === branchId);
  const canSubmit = Boolean(name.trim() && phone.trim() && date && time);

  useEffect(() => {
    if (open) return;

    const timer = window.setTimeout(() => {
      setIsSubmitted(false);
      setIsSubmitting(false);
    }, 200);

    return () => window.clearTimeout(timer);
  }, [open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
    }, 650);
  }

  const waMessage = encodeURIComponent(
    `Halo BarberX! Saya ${name || "pelanggan"} ingin booking ${selectedService.name} di ${selectedBranch.name} pada ${date || "-"} pukul ${time || "-"} WIB.`,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {isSubmitted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="space-y-5 py-2 text-center"
          >
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-emerald-400/30 bg-emerald-400/15">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-300" />
            </div>
            <div className="space-y-2">
              <DialogTitle className="text-xl">
                Booking berhasil dibuat!
              </DialogTitle>
              <DialogDescription>
                Slot kamu sudah kami tahan 30 menit. Konfirmasi lewat WhatsApp
                agar barber langsung kami jadwalkan.
              </DialogDescription>
            </div>

            <div className="glass-card space-y-2 p-4 text-left text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600 dark:text-slate-400">
                  Cabang
                </span>
                <span className="font-medium">{selectedBranch.name}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600 dark:text-slate-400">
                  Layanan
                </span>
                <span className="font-medium">{selectedService.name}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600 dark:text-slate-400">
                  Jadwal
                </span>
                <span className="font-medium">
                  {date} · {time} WIB
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600 dark:text-slate-400">
                  Estimasi
                </span>
                <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                  {formatRupiah(selectedService.price)}
                </span>
              </div>
            </div>

            <DialogFooter className="sm:justify-center">
              <Button asChild size="lg">
                <a
                  href={`https://wa.me/6281200000801?text=${waMessage}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle />
                  Konfirmasi via WhatsApp
                </a>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onOpenChange(false)}
              >
                Selesai
              </Button>
            </DialogFooter>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <DialogHeader>
              <Badge variant="cyan" className="w-fit">
                <CalendarCheck className="h-3 w-3" />
                Reservasi Online
              </Badge>
              <DialogTitle className="text-xl">
                Booking Pangkas Favoritmu
              </DialogTitle>
              <DialogDescription>
                Pilih cabang, layanan, barber, dan jam kedatangan. Konfirmasi
                instan via WhatsApp.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="booking-branch">Cabang</Label>
                <Select
                  id="booking-branch"
                  value={branchId}
                  onChange={(event) => {
                    setBranchId(event.target.value);
                    setBarberId("");
                  }}
                >
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} — {branch.city}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="booking-service">Layanan</Label>
                <Select
                  id="booking-service"
                  value={serviceId}
                  onChange={(event) => setServiceId(event.target.value)}
                >
                  {services
                    .filter((service) => service.category !== "RETAIL")
                    .map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name} — {formatRupiah(service.price)}
                      </option>
                    ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="booking-barber">Barber Favorit</Label>
                <Select
                  id="booking-barber"
                  value={barberId}
                  onChange={(event) => setBarberId(event.target.value)}
                >
                  <option value="">Pilih nanti di outlet</option>
                  {branchBarbers.map((barber) => (
                    <option key={barber.id} value={barber.id}>
                      {barber.name} · ⭐ {barber.rating}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="booking-date">Tanggal Kedatangan</Label>
                <Input
                  id="booking-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Jam Slot Tersedia</Label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {bookingTimeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTime(slot)}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-sm font-medium transition-all duration-200",
                      time === slot
                        ? "border-cyan-400/60 bg-cyan-400/20 text-slate-900 dark:text-white"
                        : "border-white/20 bg-white/5 text-slate-700 hover:bg-white/20 dark:border-white/10 dark:text-slate-200",
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="booking-name">Nama Lengkap</Label>
                <Input
                  id="booking-name"
                  placeholder="Nama kamu"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="booking-phone">No. WhatsApp</Label>
                <Input
                  id="booking-phone"
                  inputMode="tel"
                  placeholder="0812xxxxxxx"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </div>
            </div>

            <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-3 text-xs">
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <MapPin className="h-3.5 w-3.5" />
                {selectedBranch.address}
              </span>
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5" />
                {selectedService.durationMinutes} menit
              </span>
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Scissors className="h-3.5 w-3.5" />
                {selectedService.category}
              </span>
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <UserRound className="h-3.5 w-3.5" />
                {branchBarbers.length} barber siap
              </span>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" size="lg" disabled={!canSubmit || isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <CalendarCheck />
                )}
                Konfirmasi Booking
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
