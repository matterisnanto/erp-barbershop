import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cabang & Outlet — BarberX ERP",
  description:
    "Manajemen data cabang BarberX: alamat, jam operasional, koordinat GPS geofencing, dan status aktif.",
};

export default function BranchesPage() {
  return <BranchesPageClient />;
}

import { BranchesPageClient } from "./branches-page-client";
