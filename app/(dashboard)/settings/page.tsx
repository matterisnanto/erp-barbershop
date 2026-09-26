import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Preferensi Sistem — BarberX ERP",
  description:
    "Pengaturan umum sistem ERP: nama perusahaan, konfigurasi tax, receipt header, dan preferensi global.",
};

export default function SettingsPage() {
  return <SettingsPageClient />;
}

import { SettingsPageClient } from "./settings-page-client";
