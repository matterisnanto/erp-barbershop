import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { ThemeProvider } from "@/components/theme-provider";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "BarberX ERP — Multi-Branch Barbershop Management",
    template: "%s · BarberX ERP",
  },
  description:
    "BarberX ERP: sistem manajemen barbershop multi-cabang dengan POS offline-first, komisi berjenjang, HRM geofencing, dan akuntansi otomatis.",
  applicationName: "BarberX ERP",
  keywords: [
    "BarberX",
    "ERP Barbershop",
    "POS Barbershop",
    "Multi Cabang",
    "Glassmorphism",
  ],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef4fb" },
    { media: "(prefers-color-scheme: dark)", color: "#090d16" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen overflow-x-hidden font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <div className="aurora-backdrop" aria-hidden="true" />
          <ServiceWorkerRegister />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
