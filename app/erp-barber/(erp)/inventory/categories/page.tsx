import type { Metadata } from "next";
import { CatalogManagement } from "@/components/inventory/catalog-management";

export const metadata: Metadata = {
  title: "Kategori Barang",
  description:
    "Pengelompokan produk berdasarkan kategori: layanan, retail, consumable.",
};

export default function CategoriesPage() {
  return (
    <div className="space-y-4">
      <CatalogManagement />
    </div>
  );
}
