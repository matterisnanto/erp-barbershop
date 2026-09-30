import type { Metadata } from "next";
import BiPageClient from "@/app/(dashboard)/bi-page-client";

export const metadata: Metadata = {
  title: "Dashboard BI — BarberX ERP",
  description: "Dashboard analitik bisnis multi-cabang BarberX.",
};

export default function DashboardPage() {
  return <BiPageClient />;
}
