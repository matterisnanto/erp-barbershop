"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  CalendarCheck,
  Clock,
  Instagram,
  MapPin,
  Navigation,
  Phone,
  Scissors,
  Star,
  Users,
} from "lucide-react";

import { BookingDialog } from "@/components/company/booking-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  branches,
  serviceCategories,
  services,
  type ServiceCategory,
} from "@/lib/mock-data";
import { cn, formatRupiah } from "@/lib/utils";

/* -- Animation variants ------------------------------------------------ */

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: "easeOut" },
  },
};

const staggerChildren: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

/* -- Static data ------------------------------------------------------- */

const navLinks = [
  { label: "Layanan", href: "#layanan" },
  { label: "Galeri", href: "#galeri" },
  { label: "Cabang", href: "#cabang" },
];

const galleryItems = [
  { id: 1, label: "Fade Cut", gradient: "from-amber-900/40 to-zinc-800" },
  { id: 2, label: "Pompadour", gradient: "from-zinc-700/60 to-zinc-900" },
  { id: 3, label: "Textured Crop", gradient: "from-amber-800/30 to-zinc-800" },
  { id: 4, label: "Classic Taper", gradient: "from-zinc-800/80 to-amber-950/40" },
  { id: 5, label: "Buzz Cut", gradient: "from-zinc-700/50 to-zinc-900" },
  { id: 6, label: "Slick Back", gradient: "from-amber-900/30 to-zinc-800/80" },
];

const stats = [
  { label: "Cabang", value: "4" },
  { label: "Pelanggan", value: "27.400+" },
  { label: "Rating", value: "4.9/5" },
  { label: "Barber", value: "38" },
];
/* -- Component --------------------------------------------------------- */

/** Dark-minimalist public company profile. Always dark mode. */
export function CompanyLanding() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ServiceCategory | "ALL">(
    "ALL",
  );
  const [activeBranchId, setActiveBranchId] = useState(branches[0].id);

  const activeBranch =
    branches.find((branch) => branch.id === activeBranchId) ?? branches[0];

  const visibleServices =
    activeCategory === "ALL"
      ? services
      : services.filter((service) => service.category === activeCategory);

  const mapBboxDelta = 0.012;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${activeBranch.longitude - mapBboxDelta}%2C${activeBranch.latitude - mapBboxDelta}%2C${activeBranch.longitude + mapBboxDelta}%2C${activeBranch.latitude + mapBboxDelta}&layer=mapnik&marker=${activeBranch.latitude}%2C${activeBranch.longitude}`;

  return (
    <div className="dark relative min-h-screen bg-[#09090b] text-white">
      {/* -- Navbar ------------------------------------------------------ */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#09090b]/80 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/company-profile" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-lg shadow-amber-500/20">
              <Scissors className="h-4 w-4" strokeWidth={2.1} />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-white">
                BarberX
              </span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                Premium Barbershop
              </span>
            </span>
          </Link>

          <div className="ml-6 hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/login"
              className="hidden rounded-lg px-3 py-1.5 text-sm text-zinc-500 transition-colors hover:bg-white/5 hover:text-zinc-300 lg:block"
            >
              Login ERP
            </Link>
            <Button
              size="sm"
              className="border border-amber-500/30 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 hover:text-amber-300"
              onClick={() => setBookingOpen(true)}
            >
              <CalendarCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Booking Sekarang</span>
              <span className="sm:hidden">Booking</span>
            </Button>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-20 px-4 pb-24 pt-10 sm:px-6 sm:pt-16">
        {/* -- Hero ------------------------------------------------------- */}
        <section id="beranda" className="scroll-mt-28">
          <div className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-br from-zinc-900 via-[#0c0c0e] to-zinc-900 p-8 sm:p-12">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
            <div className="relative z-10 mx-auto max-w-2xl text-center">
              <motion.div
                variants={staggerChildren}
                initial="hidden"
                animate="show"
                className="space-y-6"
              >
                <motion.div variants={fadeUp}>
                  <Badge className="border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-400">
                    <Scissors className="h-3 w-3" />
                    Premium Multi-Cabang
                  </Badge>
                </motion.div>

                <motion.h1
                  variants={fadeUp}
                  className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl"
                >
                  Barbershop premium yang dikelola{" "}
                  <span className="text-amber-400">presisi &amp; modern</span>
                </motion.h1>

                <motion.p
                  variants={fadeUp}
                  className="mx-auto max-w-xl text-sm font-light text-zinc-400 sm:text-base"
                >
                  Pengalaman pangkas rambut kelas atas dengan teknologi modern.
                  Booking cepat, harga transparan, hasil presisi.
                </motion.p>

                <motion.div
                  variants={fadeUp}
                  className="flex flex-wrap items-center justify-center gap-3"
                >
                  <Button
                    size="lg"
                    className="border border-amber-500/30 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 hover:text-amber-300"
                    onClick={() => setBookingOpen(true)}
                  >
                    <CalendarCheck />
                    Booking Sekarang
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-white/10 bg-transparent text-zinc-300 hover:bg-white/5"
                  >
                    <a href="#layanan">Lihat Layanan</a>
                  </Button>
                </motion.div>

                <motion.div
                  variants={fadeUp}
                  className="grid grid-cols-2 gap-4 pt-6 sm:grid-cols-4"
                >
                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
                    >
                      <p className="text-2xl font-bold text-amber-400">
                        {stat.value}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">{stat.label}</p>
                    </div>
                  ))}
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>
        {/* -- Katalog Layanan -------------------------------------------- */}
        <section id="layanan" className="scroll-mt-28 space-y-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              className="max-w-2xl space-y-3"
            >
              <Badge className="border border-white/10 bg-white/5 px-3 py-1 text-zinc-400">
                <Scissors className="h-3 w-3" />
                Katalog Layanan
              </Badge>
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                Harga jujur, hasil presisi
              </h2>
              <p className="text-sm font-light text-zinc-400 sm:text-base">
                Pilih kategori untuk melihat detail durasi dan harga.
              </p>
            </motion.div>

            <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setActiveCategory("ALL")}
                className={cn(
                  "shrink-0 snap-start rounded-xl border px-4 py-2 text-sm font-medium transition-all duration-200",
                  activeCategory === "ALL"
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-400"
                    : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200",
                )}
              >
                Semua
              </button>
              {serviceCategories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(category.id)}
                  className={cn(
                    "shrink-0 snap-start rounded-xl border px-4 py-2 text-sm font-medium transition-all duration-200",
                    activeCategory === category.id
                      ? "border-amber-500/50 bg-amber-500/15 text-amber-400"
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200",
                  )}
                >
                  {category.label}
                </button>
              ))}
            </div>
          </div>

          <motion.div
            variants={staggerChildren}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {visibleServices.map((service) => (
              <motion.article
                key={service.id}
                variants={fadeUp}
                layout
                className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 backdrop-blur-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-white">
                      {service.name}
                    </h3>
                    <p className="text-xs uppercase tracking-wide text-zinc-500">
                      {serviceCategories.find(
                        (cat) => cat.id === service.category,
                      )?.label ?? service.category}
                    </p>
                  </div>
                  {service.popular ? (
                    <Badge className="shrink-0 border border-amber-500/30 bg-amber-500/10 text-amber-400">
                      <Star className="h-3 w-3" />
                      Favorit
                    </Badge>
                  ) : null}
                </div>

                <p className="flex-1 text-sm leading-relaxed text-zinc-400">
                  {service.description}
                </p>

                <div className="flex items-center justify-between gap-3 border-t border-zinc-800 pt-3.5">
                  <div className="flex items-center gap-3 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {service.durationMinutes > 0
                        ? `${service.durationMinutes} menit`
                        : "Tanpa durasi"}
                    </span>
                  </div>
                  <p className="text-lg font-bold tracking-tight text-white">
                    {formatRupiah(service.price)}
                  </p>
                </div>
              </motion.article>
            ))}
          </motion.div>
        </section>
        {/* -- Galeri Portofolio ------------------------------------------ */}
        <section id="galeri" className="scroll-mt-28 space-y-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            className="max-w-2xl space-y-3"
          >
            <Badge className="border border-white/10 bg-white/5 px-3 py-1 text-zinc-400">
              <Scissors className="h-3 w-3" />
              Portofolio
            </Badge>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Hasil Cukur Terbaik
            </h2>
            <p className="text-sm font-light text-zinc-400 sm:text-base">
              Koleksi gaya rambut dari barber bersertifikat kami.
            </p>
          </motion.div>

          <motion.div
            variants={staggerChildren}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3"
          >
            {galleryItems.map((item) => (
              <motion.div
                key={item.id}
                variants={fadeUp}
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-br",
                  item.gradient,
                )}
              >
                <div className="absolute inset-0 flex items-end p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <span className="rounded-lg bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                    {item.label}
                  </span>
                </div>
                <div className="flex h-full items-center justify-center">
                  <Scissors className="h-8 w-8 text-zinc-700 transition-transform duration-300 group-hover:scale-110 group-hover:text-amber-500/60" />
                </div>
              </motion.div>
            ))}
          </motion.div>
        </section>
        {/* -- Lokasi Cabang ---------------------------------------------- */}
        <section id="cabang" className="scroll-mt-28 space-y-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            className="max-w-2xl space-y-3"
          >
            <Badge className="border border-white/10 bg-white/5 px-3 py-1 text-zinc-400">
              <MapPin className="h-3 w-3" />
              Jaringan Cabang
            </Badge>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Temukan cabang terdekat
            </h2>
            <p className="text-sm font-light text-zinc-400 sm:text-base">
              Pilih cabang untuk melihat jam operasional dan peta lokasi.
            </p>
          </motion.div>

          <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
            <div className="space-y-3">
              {branches.map((branch) => (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => setActiveBranchId(branch.id)}
                  className={cn(
                    "w-full rounded-2xl border p-4 text-left transition-all duration-200",
                    activeBranchId === branch.id
                      ? "border-amber-500/40 bg-amber-500/10"
                      : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-800/50",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {branch.name}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">
                        {branch.address}
                      </p>
                    </div>
                    <Badge
                      className={cn(
                        "shrink-0",
                        branch.isOpen
                          ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                          : "border border-zinc-700 bg-zinc-800 text-zinc-500",
                      )}
                    >
                      {branch.isOpen ? "Buka" : "Tutup"}
                    </Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {branch.openHours}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {branch.phone}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {branch.rating}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 p-2">
              <iframe
                key={activeBranch.id}
                title={`Peta lokasi ${activeBranch.name}`}
                src={mapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-[360px] w-full rounded-xl border border-zinc-800 sm:h-[420px]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
                <p className="text-sm font-medium text-white">
                  {activeBranch.name}
                </p>
                <div className="flex gap-2">
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="border-white/10 bg-transparent text-zinc-300 hover:bg-white/5"
                  >
                    <a
                      href={`https://wa.me/${activeBranch.phone.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    className="border border-amber-500/30 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25"
                  >
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${activeBranch.latitude},${activeBranch.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Google Maps
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* -- CTA -------------------------------------------------------- */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          className="overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-br from-amber-900/20 via-[#0c0c0e] to-zinc-900 p-8 text-center sm:p-12"
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <Badge className="mx-auto border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-400">
              <Users className="h-3 w-3" />
              Sudah dipercaya 27.400+ pelanggan
            </Badge>
            <h2 className="text-balance text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Siap tampil rapi minggu ini?
            </h2>
            <p className="text-sm font-light text-zinc-400 sm:text-base">
              Pilih cabang, barber favorit, dan jam kedatangan. Konfirmasi
              instan via WhatsApp.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                size="lg"
                className="border border-amber-500/30 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 hover:text-amber-300"
                onClick={() => setBookingOpen(true)}
              >
                <CalendarCheck />
                Booking Online
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/10 bg-transparent text-zinc-300 hover:bg-white/5"
              >
                <a
                  href="https://wa.me/6281200000801"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Phone className="h-4 w-4" />
                  Hubungi Kami
                </a>
              </Button>
            </div>
          </div>
        </motion.section>
      </main>

      {/* -- Footer ------------------------------------------------------- */}
      <footer className="border-t border-white/5 bg-[#09090b]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-white">
                <Scissors className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <span className="text-sm font-bold tracking-tight text-white">
                BarberX
              </span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-zinc-500">
              Barbershop premium multi-cabang dengan layanan terbaik. Booking
              online, harga transparan, hasil presisi.
            </p>
            <p className="flex items-center gap-2 text-xs text-zinc-600">
              <Instagram className="h-3.5 w-3.5" />
              @barberx.id
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-600">
              Layanan
            </p>
            <ul className="space-y-2 text-sm text-zinc-400">
              {services.slice(0, 4).map((service) => (
                <li key={service.id}>{service.name}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-600">
              Cabang
            </p>
            <ul className="space-y-2 text-sm text-zinc-400">
              {branches.map((branch) => (
                <li key={branch.id}>
                  {branch.name} \u00b7 {branch.city}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 px-4 py-5 text-center text-xs text-zinc-600 sm:px-6">
          \u00a9 {new Date().getFullYear()} BarberX. All rights reserved.
        </div>
      </footer>

      {/* -- Mobile sticky CTA ------------------------------------------- */}
      <div className="fixed bottom-5 right-4 z-30 sm:hidden">
        <Button
          size="lg"
          className="border border-amber-500/30 bg-amber-500/15 text-amber-400 shadow-lg shadow-amber-500/10 hover:bg-amber-500/25"
          onClick={() => setBookingOpen(true)}
        >
          <CalendarCheck />
          Booking
        </Button>
      </div>

      <BookingDialog open={bookingOpen} onOpenChange={setBookingOpen} />
    </div>
  );
}
