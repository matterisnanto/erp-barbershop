import type { Metadata } from "next";
import { SettingsPageClient } from "@/app/(dashboard)/settings/settings-page-client";

export const metadata: Metadata = {
  title: "Preferensi Sistem — BarberX ERP",
  description: "Pengaturan umum sistem ERP: nama perusahaan, konfigurasi tax, receipt header, dan preferensi global.",
};

export default function SettingsPage() {
  return <SettingsPageClient />;
}
