"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Clock,
  Crown,
  Instagram,
  MapPin,
  Navigation,
  Phone,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";

import { BookingDialog } from "@/components/company/booking-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  branches,
  peakHours,
  serviceCategories,
  services,
  type ServiceCategory,
} from "@/lib/mock-data";
import { cn, formatRupiah } from "@/lib/utils";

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

const navLinks = [
  { label: "Beranda", href: "#beranda" },
  { label: "Keunggulan", href: "#keunggulan" },
  { label: "Layanan", href: "#layanan" },
  { label: "Cabang", href: "#cabang" },
];

const highlights = [
  {
    icon: Zap,
    title: "POS Kasir Offline-First",
    description:
      "Transaksi tetap berjalan saat internet mati, lalu tersinkron otomatis ke cloud tanpa duplikasi.",
  },
  {
    icon: TrendingUp,
    title: "Komisi Berjenjang Real-Time",
    description:
      "Barber memantau omset berjalan, tier komisi aktif, dan target berikutnya langsung dari HP.",
  },
  {
    icon: MapPin,
    title: "Absensi GPS + Foto Selfie",
    description:
      "Validasi radius lokasi cabang dan selfie wajib untuk mencegah absensi titipan.",
  },
  {
    icon: ShieldCheck,
    title: "Akuntansi Otomatis",
    description:
      "Jurnal double-entry terbentuk otomatis dari transaksi POS, purchase order, dan retur vendor.",
  },
];

const stats = [
  { label: "Cabang Premium", value: "4" },
  { label: "Pelanggan Setia", value: "27.400+" },
  { label: "Rating Rata-rata", value: "4.9/5" },
  { label: "Barber Bersertifikat", value: "38" },
];

/** Public company profile & landing page with glassmorphic hero and booking modal. */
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
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${
    activeBranch.longitude - mapBboxDelta
  }%2C${activeBranch.latitude - mapBboxDelta}%2C${
    activeBranch.longitude + mapBboxDelta
  }%2C${
    activeBranch.latitude + mapBboxDelta
  }&layer=mapnik&marker=${activeBranch.latitude}%2C${activeBranch.longitude}`;

  return (
    <div className="relative">
      {/* ── Public navbar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <nav className="glass-panel mx-auto flex max-w-7xl items-center gap-3 px-3 py-2.5 sm:px-5">
          <Link href="/company-profile" className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg shadow-cyan-500/25">
              <Scissors className="h-5 w-5" strokeWidth={2.1} />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                BarberX
              </span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-600 dark:text-slate-400">
                Premium Barbershop
              </span>
            </span>
          </Link>

          <div className="ml-4 hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-white/20 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              className="hidden rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-white/20 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white lg:block"
            >
              Login ERP
            </Link>
            <ThemeToggle />
            <Button size="sm" onClick={() => setBookingOpen(true)}>
              <CalendarCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Booking Online</span>
              <span className="sm:hidden">Booking</span>
            </Button>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl space-y-24 px-3 pb-24 pt-10 sm:px-6 sm:pt-16">
        {/* ── Hero ────────────────────────────────────────────────────── */}
        <section id="beranda" className="scroll-mt-28">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <motion.div
              variants={staggerChildren}
              initial="hidden"
              animate="show"
              className="space-y-7"
            >
              <motion.div variants={fadeUp}>
                <Badge variant="cyan" className="px-3 py-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  Apple Glassmorphism · Multi-Cabang
                </Badge>
              </motion.div>

              <motion.h1
                variants={fadeUp}
                className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl"
              >
                Barbershop premium yang dikelola
                <span className="bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 bg-clip-text text-transparent">
                  {" "}
                  presisi & modern
                </span>
              </motion.h1>

              <motion.p
                variants={fadeUp}
                className="max-w-xl text-base leading-relaxed text-slate-700 dark:text-slate-300 sm:text-lg"
              >
                Satu ekosistem ERP untuk kasir cepat, stok multi-cabang, komisi
                barber berjenjang, absensi GPS, hingga pembukuan otomatis.
                Pesan slot pangkas favoritmu langsung dari halaman ini.
              </motion.p>

              <motion.div
                variants={fadeUp}
                className="flex flex-wrap items-center gap-3"
              >
                <Button size="lg" onClick={() => setBookingOpen(true)}>
                  <CalendarCheck />
                  Booking Sekarang
                </Button>
                <Button asChild size="lg" variant="glass">
                  <a href="#layanan" className="text-slate-900 dark:text-white">
                    Lihat Katalog Layanan
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </Button>
              </motion.div>

              <motion.dl
                variants={fadeUp}
                className="grid grid-cols-2 gap-3 sm:grid-cols-4"
              >
                {stats.map((stat) => (
                  <div key={stat.label} className="glass-card p-3.5">
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-600 dark:text-slate-400">
                      {stat.label}
                    </dt>
                    <dd className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </motion.dl>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}
              className="relative"
            >
              <div className="glass-card space-y-5 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-600 dark:text-slate-400">
                      Pendapatan Hari Ini
                    </p>
                    <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                      Rp 18.450.000
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-300">
                      <TrendingUp className="h-3.5 w-3.5" />
                      +14,2% vs kemarin
                    </p>
                  </div>
                  <Badge variant="success">
                    <Store className="h-3 w-3" />
                    4 cabang live
                  </Badge>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-600 dark:text-slate-400">
                    Jam Sibuk (Peak Hours)
                  </p>
                  <div className="flex h-24 items-end gap-1.5">
                    {peakHours.map((hour) => (
                      <div
                        key={hour.hour}
                        className="flex-1 rounded-t-md bg-gradient-to-t from-cyan-500/30 to-blue-500/70"
                        style={{ height: `${hour.load}%` }}
                        title={`${hour.hour}:00 · ${hour.load}% kapasitas`}
                      />
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-500">
                    <span>09:00</span>
                    <span>14:00</span>
                    <span>20:00</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-white/20 pt-4 dark:border-white/10">
                  <div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      AOV
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Rp 96.500
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Transaksi
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      1.284
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Margin
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      68,2%
                    </p>
                  </div>
                </div>
              </div>

              <motion.div
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="glass-card absolute -bottom-6 -left-2 hidden w-64 p-4 sm:block lg:-left-10"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-sm font-bold text-white">
                    RP
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-white">
                      Rizky Pratama
                      <BadgeCheck className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-300" />
                    </p>
                    <p className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      4.9 · Fade & Pompadour
                    </p>
                  </div>
                </div>
                <div className="mt-3 rounded-xl border border-white/20 bg-white/10 p-2.5 text-[11px] text-slate-700 dark:border-white/10 dark:text-slate-300">
                  Tier 3 · Komisi 15% — 82% menuju target bulan ini
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* ── Keunggulan ──────────────────────────────────────────────── */}
        <section id="keunggulan" className="scroll-mt-28 space-y-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            className="max-w-2xl space-y-3"
          >
            <Badge variant="glass">
              <Crown className="h-3 w-3" />
              Kenapa BarberX
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Operasional rapi, tanpa drama spreadsheet
            </h2>
            <p className="text-slate-700 dark:text-slate-300">
              Semua modul saling terhubung dalam satu sistem, dari kasir hingga
              laporan keuangan konsolidasi.
            </p>
          </motion.div>

          <motion.div
            variants={staggerChildren}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <motion.article
                  key={item.title}
                  variants={fadeUp}
                  className="glass-card group space-y-3 p-5 transition-transform duration-300 hover:-translate-y-1"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/25 bg-white/15 text-cyan-700 dark:text-cyan-300">
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300/90">
                    {item.description}
                  </p>
                </motion.article>
              );
            })}
          </motion.div>
        </section>

        {/* ── Katalog Layanan ─────────────────────────────────────────── */}
        <section id="layanan" className="scroll-mt-28 space-y-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              className="max-w-2xl space-y-3"
            >
              <Badge variant="glass">
                <Scissors className="h-3 w-3" />
                Katalog Layanan
              </Badge>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                Harga jujur, hasil presisi
              </h2>
              <p className="text-slate-700 dark:text-slate-300">
                Pilih kategori untuk melihat detail durasi dan harga layanan
                maupun produk retail.
              </p>
            </motion.div>

            <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
              <button
                type="button"
                onClick={() => setActiveCategory("ALL")}
                className={cn(
                  "shrink-0 snap-start rounded-xl border px-4 py-2 text-sm font-medium transition-all duration-200",
                  activeCategory === "ALL"
                    ? "border-cyan-400/60 bg-cyan-400/20 text-slate-900 dark:text-white"
                    : "border-white/20 bg-white/10 text-slate-700 hover:bg-white/25 dark:border-white/10 dark:text-slate-200",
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
                      ? "border-cyan-400/60 bg-cyan-400/20 text-slate-900 dark:text-white"
                      : "border-white/20 bg-white/10 text-slate-700 hover:bg-white/25 dark:border-white/10 dark:text-slate-200",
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
                className="glass-card flex flex-col gap-4 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {service.name}
                    </h3>
                    <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {serviceCategories.find(
                        (category) => category.id === service.category,
                      )?.label ?? service.category}
                    </p>
                  </div>
                  {service.popular ? (
                    <Badge variant="warning">
                      <Star className="h-3 w-3" />
                      Favorit
                    </Badge>
                  ) : null}
                </div>

                <p className="flex-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300/90">
                  {service.description}
                </p>

                <div className="flex items-center justify-between gap-3 border-t border-white/20 pt-3.5 dark:border-white/10">
                  <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {service.durationMinutes > 0
                        ? `${service.durationMinutes} menit`
                        : "Tanpa durasi"}
                    </span>
                  </div>
                  <p className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                    {formatRupiah(service.price)}
                  </p>
                </div>
              </motion.article>
            ))}
          </motion.div>
        </section>

        {/* ── Peta Cabang ────────────────────────────────────────────── */}
        <section id="cabang" className="scroll-mt-28 space-y-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            className="max-w-2xl space-y-3"
          >
            <Badge variant="glass">
              <MapPin className="h-3 w-3" />
              Jaringan Cabang
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Temukan outlet terdekat
            </h2>
            <p className="text-slate-700 dark:text-slate-300">
              Setiap cabang punya radius geofencing absensi sendiri, sehingga
              data stok dan shift selalu akurat.
            </p>
          </motion.div>

          <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="space-y-3">
              {branches.map((branch) => {
                const isActive = branch.id === activeBranchId;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setActiveBranchId(branch.id)}
                    className={cn(
                      "glass-card w-full p-4 text-left transition-all duration-200 hover:-translate-y-0.5",
                      isActive &&
                        "border-cyan-400/50 bg-cyan-400/10 dark:border-cyan-300/30",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {branch.name}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {branch.address}
                        </p>
                      </div>
                      <Badge variant={branch.isOpen ? "success" : "warning"}>
                        {branch.isOpen ? "Buka" : "Tutup"}
                      </Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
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
                      <span className="flex items-center gap-1">
                        <Navigation className="h-3 w-3" />
                        radius {branch.radiusMeters}m
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="glass-card overflow-hidden p-2">
              <iframe
                key={activeBranch.id}
                title={`Peta lokasi ${activeBranch.name}`}
                src={mapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-[420px] w-full rounded-xl border border-white/20 dark:border-white/10"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {activeBranch.name}
                </p>
                <Button asChild size="sm" variant="glass">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${activeBranch.latitude},${activeBranch.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-900 dark:text-white"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Buka di Google Maps
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ─────────────────────────────────────────────────────── */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          className="glass-card overflow-hidden p-8 text-center sm:p-12"
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <Badge variant="cyan" className="mx-auto">
              <Users className="h-3 w-3" />
              Sudah dipercaya 27.400+ pelanggan
            </Badge>
            <h2 className="text-balance text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Siap tampil rapi minggu ini?
            </h2>
            <p className="text-slate-700 dark:text-slate-300">
              Pilih cabang, barber favorit, dan jam kedatangan. Konfirmasi
              instan lewat WhatsApp — tanpa antre lama.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button size="lg" onClick={() => setBookingOpen(true)}>
                <CalendarCheck />
                Booking Online
              </Button>
              <Button asChild size="lg" variant="glass">
                <a
                  href="https://wa.me/6281200000801"
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-900 dark:text-white"
                >
                  <Phone className="h-4 w-4" />
                  Hubungi Kami
                </a>
              </Button>
            </div>
          </div>
        </motion.section>
      </main>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/20 bg-white/5 backdrop-blur-md dark:border-white/10 dark:bg-black/20">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-white">
                <Scissors className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                BarberX ERP
              </span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-700 dark:text-slate-300/90">
              Sistem manajemen barbershop multi-cabang: POS offline-first,
              supply chain, HRM geofencing, CRM membership, hingga akuntansi
              otomatis bergaya Odoo.
            </p>
            <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Instagram className="h-3.5 w-3.5" />
              @barberx.id
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Layanan
            </p>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {services.slice(0, 4).map((service) => (
                <li key={service.id}>{service.name}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Cabang
            </p>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {branches.map((branch) => (
                <li key={branch.id}>
                  {branch.name} · {branch.city}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/20 px-4 py-5 text-center text-xs text-slate-600 dark:border-white/10 dark:text-slate-400 sm:px-6">
          © {new Date().getFullYear()} BarberX ERP · Dibangun dengan Next.js 14,
          Tailwind CSS & Apple Glassmorphism.
        </div>
      </footer>

      <div className="fixed bottom-5 right-4 z-30 sm:hidden">
        <Button size="lg" onClick={() => setBookingOpen(true)}>
          <CalendarCheck />
          Booking
        </Button>
      </div>

      <BookingDialog open={bookingOpen} onOpenChange={setBookingOpen} />
    </div>
  );
}
