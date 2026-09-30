import type { Metadata } from "next";
import { FinancePageClient } from "@/app/(dashboard)/finance/finance-page-client";

export const metadata: Metadata = {
  title: "Chart of Accounts — BarberX ERP",
  description: "Chart of Accounts, Jurnal Umum, Laporan Laba Rugi, Neraca, Arus Kas, dan Beban OpEx.",
};

export default function COAPage() {
  return <FinancePageClient />;
}
