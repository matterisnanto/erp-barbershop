import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CRM & Membership — BarberX ERP",
  description: "Database pelanggan, loyalty points, membership langganan, dan Happy Hour promo engine.",
};

export default function CRMPage() {
  return <CRMPageClient />;
}

import { CRMPageClient } from "./crm-page-client";