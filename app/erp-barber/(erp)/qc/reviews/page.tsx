import type { Metadata } from "next";
import { ReviewPanel } from "@/components/quality-control/review-panel";

export const metadata: Metadata = {
  title: "Rating & Eskalasi — BarberX ERP",
  description: "Panel ulasan pelanggan, rating bintang, dan eskalasi ke manajer.",
};

export default function ReviewsPage() {
  return (
    <div className="space-y-4">
      <ReviewPanel />
    </div>
  );
}
