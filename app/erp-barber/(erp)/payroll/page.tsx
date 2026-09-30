import type { Metadata } from "next";
import { PayrollPageClient } from "@/app/(dashboard)/hrm/payroll/payroll-page-client";

export const metadata: Metadata = {
  title: "Payroll & Komisi — BarberX ERP",
  description: "Perhitungan gaji, komisi progresif barber, dan bonus karyawan per cabang.",
};

export default function PayrollPage() {
  return <PayrollPageClient />;
}
