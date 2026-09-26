import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pengguna & Role — BarberX ERP",
  description:
    "Manajemen pengguna sistem, penugasan role RBAC, dan kontrol akses per cabang.",
};

export default function UsersPage() {
  return <UsersPageClient />;
}

import { UsersPageClient } from "./users-page-client";
