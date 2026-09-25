"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Fingerprint,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import {
  signInWithPasswordAction,
  signInWithPinAction,
} from "@/app/(auth)/login/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type LoginMode = "pin" | "password";

interface LoginFormProps {
  configured: boolean;
  serviceRoleReady: boolean;
  nextPath: string;
}

const PIN_LENGTH = 6;

const KEYPAD: (string | "clear" | "back")[] = [
  "1", "2", "3",
  "4", "5", "6",
  "7", "8", "9",
  "clear", "0", "back",
];

/** Shown when .env.local has no Supabase credentials yet. */
function SetupNotice() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="glass-card w-full max-w-xl space-y-5 p-7"
    >
      <Badge variant="warning">
        <Database className="h-3 w-3" />
        Backend belum terhubung
      </Badge>

      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Supabase belum dikonfigurasi
        </h1>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          Login staff aktif begitu kredensial Supabase terpasang. Sampai saat
          itu aplikasi berjalan dalam <strong>mode demo</strong> memakai data
          contoh, sehingga dashboard bisa dipreview tanpa backend.
        </p>
      </div>

      <ol className="space-y-3 text-sm">
        {[
          "Salin .env.example menjadi .env.local.",
          "Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY.",
          "Jalankan migrasi: npx supabase link --project-ref <ref> && npx supabase db push",
          "Jalankan supabase/seed.sql, lalu buat akun staff + public.set_user_pin().",
        ].map((step, index) => (
          <li key={step} className="flex gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-white/25 bg-white/15 text-xs font-semibold text-slate-800 dark:text-white">
              {index + 1}
            </span>
            <span className="text-slate-700 dark:text-slate-300">{step}</span>
          </li>
        ))}
      </ol>

      <div className="glass-card flex items-start gap-3 p-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-300" />
        <span>
          26 tabel, RLS multi-cabang, dan login PIN 6-digit sudah siap di folder{" "}
          <code className="rounded bg-white/15 px-1 py-0.5">supabase/</code> —
          lihat <code className="rounded bg-white/15 px-1 py-0.5">supabase/README.md</code>{" "}
          untuk resep lengkap pembuatan akun staff.
        </span>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/">
            <ArrowLeft />
            Lihat Dashboard (mode demo)
          </Link>
        </Button>
        <Button asChild size="lg" variant="glass">
          <Link href="/company-profile" className="text-slate-900 dark:text-white">
            Company Profile
          </Link>
        </Button>
      </div>
    </motion.div>
  );
}

export function LoginForm({
  configured,
  serviceRoleReady,
  nextPath,
}: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>(serviceRoleReady ? "pin" : "password");
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function resolveTarget(redirectTo?: string) {
    if (nextPath && nextPath !== "/") return nextPath;

    return redirectTo ?? "/";
  }

  function submitPin(candidate: string) {
    setError(null);

    startTransition(async () => {
      const result = await signInWithPinAction({ identifier, pin: candidate });

      if (!result.ok) {
        setError(result.message ?? "Login PIN gagal.");
        setPin("");
        return;
      }

      router.replace(resolveTarget(result.redirectTo));
      router.refresh();
    });
  }

  function appendDigit(digit: string) {
    if (isPending || pin.length >= PIN_LENGTH) return;

    const nextPin = `${pin}${digit}`;
    setPin(nextPin);
    setError(null);

    if (nextPin.length === PIN_LENGTH) {
      submitPin(nextPin);
    }
  }

  function removeDigit() {
    if (isPending) return;
    setPin((current) => current.slice(0, -1));
  }

  // Physical keyboard support for tablets with a keyboard case.
  useEffect(() => {
    if (mode !== "pin") return;

    function onKeyDown(event: KeyboardEvent) {
      if (document.activeElement instanceof HTMLInputElement) return;

      if (/^[0-9]$/.test(event.key)) {
        appendDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        removeDigit();
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function submitPassword() {
    setError(null);

    startTransition(async () => {
      const result = await signInWithPasswordAction({ email, password });

      if (!result.ok) {
        setError(result.message ?? "Login gagal.");
        return;
      }

      router.replace(resolveTarget(result.redirectTo));
      router.refresh();
    });
  }

  if (!configured) {
    return <SetupNotice />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="glass-card w-full max-w-lg space-y-6 p-7"
    >
      <div className="space-y-3 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-white/25 bg-gradient-to-br from-cyan-400/30 to-blue-600/30">
          <ShieldCheck className="h-7 w-7 text-cyan-700 dark:text-cyan-300" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Masuk ke BarberX ERP
        </h1>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          Kasir dan barber memakai PIN 6-digit. Manager ke atas memakai email
          dan password.
        </p>
      </div>

      {/* ── Mode switch ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/20 bg-white/5 p-1.5 dark:border-white/10">
        {(
          [
            { id: "pin", label: "PIN 6-Digit", icon: Fingerprint },
            { id: "password", label: "Email & Password", icon: KeyRound },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setError(null);
              }}
              className={cn(
                "relative flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                active
                  ? "border border-white/30 bg-white/30 text-slate-900 shadow-md dark:border-white/15 dark:bg-white/15 dark:text-white"
                  : "border border-transparent text-slate-600 hover:bg-white/15 dark:text-slate-300",
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {error ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-400/15 p-3 text-sm text-red-700 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {mode === "pin" ? (
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="pin-identifier">Email / No. HP / Kode Karyawan</Label>
            <Input
              id="pin-identifier"
              autoComplete="username"
              placeholder="mis. AW-001 atau 081200000801"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
            />
          </div>

          <div className="space-y-3">
            <Label>PIN {PIN_LENGTH} Digit</Label>
            <div className="flex justify-center gap-2.5">
              {Array.from({ length: PIN_LENGTH }).map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    "h-3.5 w-3.5 rounded-full border transition-all duration-200",
                    index < pin.length
                      ? "border-cyan-400/60 bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.6)]"
                      : "border-white/30 bg-white/10 dark:border-white/20",
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {KEYPAD.map((key) => {
              if (key === "clear") {
                return (
                  <button
                    key="clear"
                    type="button"
                    onClick={() => {
                      setPin("");
                      setError(null);
                    }}
                    className="glass-button h-14 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    CLEAR
                  </button>
                );
              }

              if (key === "back") {
                return (
                  <button
                    key="back"
                    type="button"
                    onClick={removeDigit}
                    aria-label="Hapus digit"
                    className="glass-button grid h-14 place-items-center"
                  >
                    <ArrowLeft className="h-4 w-4 text-slate-900 dark:text-white" />
                  </button>
                );
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => appendDigit(key)}
                  disabled={isPending}
                  className="glass-button h-14 text-lg font-semibold text-slate-900 disabled:opacity-50 dark:text-white"
                >
                  {key}
                </button>
              );
            })}
          </div>

          <Button
            size="lg"
            className="w-full"
            disabled={isPending || pin.length !== PIN_LENGTH || identifier.length === 0}
            onClick={() => submitPin(pin)}
          >
            {isPending ? <Loader2 className="animate-spin" /> : <LogIn />}
            Masuk dengan PIN
          </Button>

          {!serviceRoleReady ? (
            <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-700 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              SUPABASE_SERVICE_ROLE_KEY belum diset, sehingga PIN belum bisa
              diverifikasi di server.
            </p>
          ) : null}
        </div>
      ) : (
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            submitPassword();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                placeholder="nama@barberx.id"
                className="pl-10"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="••••••••"
                className="pl-10"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isPending}
          >
            {isPending ? <Loader2 className="animate-spin" /> : <LogIn />}
            Masuk
          </Button>
        </form>
      )}

      <div className="flex items-center justify-center gap-2 border-t border-white/20 pt-4 text-center text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
        <Sparkles className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
        Role-based access: akses modul otomatis menyesuaikan jabatan Anda.
      </div>
    </motion.div>
  );
}
