import type { Metadata } from "next";
import { CRMPageClient } from "@/app/(dashboard)/crm/crm-page-client";

export const metadata: Metadata = {
  title: "Database Pelanggan — BarberX ERP",
  description: "Database pelanggan, loyalty points, membership langganan, dan Happy Hour promo engine.",
};

export default function CustomersPage() {
  return <CRMPageClient />;
}
