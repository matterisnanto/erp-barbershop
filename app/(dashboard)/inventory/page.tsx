import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Inventory / Stok Barang — BarberX ERP",
  description:
    "Manajemen inventaris produk retail & consumable per cabang dengan real-time stock level.",
};

export default function InventoryPage() {
  return <InventoryPageClient />;
}

import { InventoryPageClient } from "./inventory-page-client";
