import type { Metadata } from "next";
import { ReportsPageClient } from "../reports/reports-page-client";

export const metadata: Metadata = {
  title: "BI Analytics & Executive Report — BarberX ERP",
  description: "Analitik bisnis konsolidasi multi-cabang BarberX.",
};

export default function AnalyticsPage() {
  return <ReportsPageClient />;
}