import type { Metadata } from "next";
import { QCPageClient } from "@/app/(dashboard)/quality-control/qc-page-client";

export const metadata: Metadata = {
  title: "Inspeksi SOP & QC — BarberX ERP",
  description: "Ulasan pelanggan, rating bintang, escalation alerts, dan checklist audit SOP kebersihan.",
};

export default function InspectionsPage() {
  return <QCPageClient />;
}
