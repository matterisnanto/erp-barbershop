import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Akses Ditolak",
};

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="glass-card w-full max-w-lg space-y-5 p-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-red-400/30 bg-red-400/15">
          <ShieldAlert className="h-8 w-8 text-red-600 dark:text-red-300" />
        </div>

        <Badge variant="danger" className="mx-auto">
          403 · Forbidden
        </Badge>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Akses ditolak
          </h1>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Role Anda tidak memiliki izin untuk membuka modul ini. Hubungi
            Branch Manager atau Super Admin bila Anda merasa ini keliru.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/">
              <ArrowLeft />
              Kembali ke Dashboard
            </Link>
          </Button>
          <Button asChild size="lg" variant="glass">
            <Link href="/login" className="text-slate-900 dark:text-white">
              Ganti Akun
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
