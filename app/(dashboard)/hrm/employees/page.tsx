import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manajemen Karyawan — BarberX ERP",
  description:
    "Database karyawan, penugasan cabang, komisi tier, dan status keaktifan.",
};

export default function EmployeesPage() {
  return <EmployeesPageClient />;
}

import { EmployeesPageClient } from "./employees-page-client";
