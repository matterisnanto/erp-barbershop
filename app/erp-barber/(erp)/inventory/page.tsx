import type { Metadata } from "next";
import { InventoryPageClient } from "@/app/(dashboard)/inventory/inventory-page-client";

export const metadata: Metadata = {
  title: "Inventory / Stok Barang — BarberX ERP",
  description: "Manajemen inventaris produk retail & consumable per cabang dengan real-time stock level.",
};

export default function InventoryPage() {
  return <InventoryPageClient />;
}
