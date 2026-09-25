import type { Metadata } from "next";
import Link from "next/link";
import { CloudOff, RefreshCw, ShieldCheck, WifiOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Mode Offline",
  description:
    "Halaman ini muncul saat perangkat kehilangan koneksi. Kasir tetap dapat menerima transaksi yang tersimpan lokal.",
};

/**
 * Served by the service worker when a navigation fails on a cache miss.
 * Kept free of any data dependency so it renders with no network.
 */
export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="glass-card w-full max-w-lg space-y-5 p-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-amber-400/30 bg-amber-400/15">
          <WifiOff className="h-8 w-8 text-amber-600 dark:text-amber-300" />
        </div>

        <Badge variant="warning" className="mx-auto">
          <CloudOff className="h-3 w-3" />
          Offline
        </Badge>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Tidak ada koneksi internet
          </h1>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Halaman ini belum tersimpan di perangkat. Buka POS Kasir untuk
            tetap berjualan — katalog dan transaksi berjalan dari penyimpanan
            lokal, lalu disinkronkan otomatis saat internet kembali.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="lg">
            <Link href="/pos">
              <ShieldCheck />
              Buka POS Kasir
            </Link>
          </Button>
          <Button asChild size="lg" variant="glass">
            <Link href="/" className="text-slate-900 dark:text-white">
              <RefreshCw />
              Coba Dashboard
            </Link>
          </Button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400">
          Tip: pasang BarberX sebagai aplikasi (Install App) agar seluruh layar
          kasir tersedia tanpa internet.
        </p>
      </div>
    </main>
  );
}
