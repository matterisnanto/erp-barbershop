import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manajemen Aset — BarberX ERP",
  description: "Tracking aset fisik, penyusutan garis lurus, dan kalender maintenance per cabang.",
};

export default function AssetsPage() {
  return <AssetsPageClient />;
}

import { AssetsPageClient } from "./assets-page-client";
