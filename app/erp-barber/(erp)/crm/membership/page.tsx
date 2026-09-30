import type { Metadata } from "next";
import { MembershipPanel } from "@/components/crm/membership-panel";

export const metadata: Metadata = {
  title: "Paket Membership & Deposit — BarberX ERP",
  description: "Manajemen paket membership, deposit pelanggan, dan langganan recurring.",
};

export default function MembershipPage() {
  return (
    <div className="space-y-4">
      <MembershipPanel />
    </div>
  );
}
