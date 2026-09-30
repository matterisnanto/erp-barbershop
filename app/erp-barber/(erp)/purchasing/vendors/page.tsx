import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Building2, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Manajemen Supplier",
  description:
    "Database supplier/vendor, kontak, dan performa pengiriman.",
};

export default function VendorsPage() {
  return (
    <div className="space-y-3 sm:space-y-5">
      <section className="glass-card relative overflow-hidden p-6">
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <Building2 className="h-3 w-3" />
              Supplier Management
            </Badge>
            <Badge variant="glass">
              <ShieldCheck className="h-3 w-3" />
              Verifikasi &amp; rating supplier
            </Badge>
          </div>
          <h2 className="text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Manajemen Supplier / Vendor
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Kelola data supplier, kontak, metode pembayaran, dan histori
            pengiriman. Fitur ini terintegrasi dengan modul Purchasing untuk
            otomasi reorder.
          </p>
        </div>
        <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
      </section>
    </div>
  );
}
