import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Finance & Akuntansi — BarberX ERP",
  description: "Chart of Accounts, Jurnal Umum, Laporan Laba Rugi, Neraca, Arus Kas, dan Beban OpEx.",
};

export default function FinancePage() {
  return <FinancePageClient />;
}

import { FinancePageClient } from "./finance-page-client";
