import type { Metadata } from "next";
import { PromoPanel } from "@/components/crm/promo-panel";

export const metadata: Metadata = {
  title: "Promo & Voucher — BarberX ERP",
  description: "Manajemen promo, diskon, voucher, dan happy hour engine.",
};

export default function PromosPage() {
  return (
    <div className="space-y-4">
      <PromoPanel />
    </div>
  );
}
