import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { PackageCheck, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Receive Goods",
  description:
    "Penerimaan barang dari purchase order, verifikasi qty, dan pencatatan stok otomatis.",
};

export default function ReceiveGoodsPage() {
  return (
    <div className="space-y-3 sm:space-y-5">
      <section className="glass-card relative overflow-hidden p-6">
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <PackageCheck className="h-3 w-3" />
              Receive Goods
            </Badge>
            <Badge variant="glass">
              <ShieldCheck className="h-3 w-3" />
              Penerimaan &amp; verifikasi stok
            </Badge>
          </div>
          <h2 className="text-base sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Penerimaan Barang dari PO
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Verifikasi penerimaan fisik terhadap purchase order, catat selisih
            qty, dan stok otomatis bertambah setelah validasi server.
          </p>
        </div>
        <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
      </section>
    </div>
  );
}
