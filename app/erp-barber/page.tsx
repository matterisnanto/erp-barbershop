import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Masuk — BarberX ERP",
  description:
    "Portal staff BarberX ERP: login PIN 6-digit untuk kasir dan barber, email & password untuk manager.",
};

interface LoginPageProps {
  searchParams?: {
    next?: string;
  };
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  const nextPath =
    typeof searchParams?.next === "string" && searchParams.next.startsWith("/")
      ? searchParams.next
      : "/erp-barber/dashboard";

  return (
    <LoginForm
      configured={isSupabaseConfigured()}
      serviceRoleReady={hasServiceRoleKey()}
      nextPath={nextPath}
    />
  );
}
