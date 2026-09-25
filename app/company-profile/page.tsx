import type { Metadata } from "next";

import { CompanyLanding } from "@/components/company/company-landing";

export const metadata: Metadata = {
  title: "Company Profile & Booking Online",
  description:
    "Kenali BarberX — barbershop premium multi-cabang. Lihat katalog layanan, lokasi cabang, dan pesan slot pangkas favoritmu secara online.",
};

export default function CompanyProfilePage() {
  return <CompanyLanding />;
}
