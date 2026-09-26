import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Executive Report — BarberX ERP",
  description:
    "Laporan bisnis konsolidasi multi-cabang: KPI, tren pendapatan, performa cabang, leaderboard barber, dan peak hours.",
};

export default function ReportsPage() {
  return <ReportsPageClient />;
}

import { ReportsPageClient } from "./reports-page-client";
