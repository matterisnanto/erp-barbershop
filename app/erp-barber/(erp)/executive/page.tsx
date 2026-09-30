import type { Metadata } from "next";
import { ReportsPageClient } from "@/app/(dashboard)/reports/reports-page-client";

export const metadata: Metadata = {
  title: "Executive Report & BI Analytics — BarberX ERP",
  description: "Laporan bisnis eksekutif & BI Analytics konsolidasi multi-cabang.",
};

export default function ExecutivePage() {
  return <ReportsPageClient />;
}
