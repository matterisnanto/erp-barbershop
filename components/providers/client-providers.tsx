"use client";

import { ToastProvider } from "@/components/ui/toaster";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
