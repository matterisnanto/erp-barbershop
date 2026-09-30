import type { Metadata } from "next";
import { EmployeesPageClient } from "@/app/(dashboard)/hrm/employees/employees-page-client";

export const metadata: Metadata = {
  title: "Manajemen Karyawan — BarberX ERP",
  description: "Database karyawan, penugasan cabang, komisi tier, dan status keaktifan.",
};

export default function EmployeesPage() {
  return <EmployeesPageClient />;
}
