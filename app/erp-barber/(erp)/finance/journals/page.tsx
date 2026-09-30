import type { Metadata } from "next";
import { JournalPanel } from "@/components/finance/journal-panel";

export const metadata: Metadata = {
  title: "Jurnal Umum — BarberX ERP",
  description: "Pencatatan jurnal umum, jurnal penyesuaian, dan posting otomatis dari modul POS & Purchasing.",
};

export default function JournalsPage() {
  return (
    <div className="space-y-4">
      <JournalPanel />
    </div>
  );
}
