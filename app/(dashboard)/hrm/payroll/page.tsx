import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Payroll & Komisi — BarberX ERP",
  description:
    "Perhitungan gaji, komisi progresif barber, dan bonus karyawan per cabang.",
};

export default function PayrollPage() {
  return <PayrollPageClient />;
}

import { PayrollPageClient } from "./payroll-page-client";
