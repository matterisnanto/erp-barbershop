import type { Metadata } from "next";
import { ReportsPanel } from "@/components/finance/reports-panel";

export const metadata: Metadata = {
  title: "Laporan Keuangan — BarberX ERP",
  description: "Laporan Laba Rugi, Neraca, Arus Kas, dan analisis beban operasional.",
};

export default function FinanceReportsPage() {
  return (
    <div className="space-y-4">
      <ReportsPanel />
    </div>
  );
}
