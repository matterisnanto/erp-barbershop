import type { Metadata } from "next";
import { UsersPageClient } from "@/app/(dashboard)/settings/users/users-page-client";

export const metadata: Metadata = {
  title: "Pengguna & Role — BarberX ERP",
  description: "Manajemen pengguna sistem, penugasan role RBAC, dan kontrol akses per cabang.",
};

export default function UsersPage() {
  return <UsersPageClient />;
}
