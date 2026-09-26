import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quality Control — BarberX ERP",
  description: "Ulasan pelanggan, rating bintang, escalation alerts, dan checklist audit SOP kebersihan.",
};

export default function QualityControlPage() {
  return <QCPageClient />;
}

import { QCPageClient } from "./qc-page-client";