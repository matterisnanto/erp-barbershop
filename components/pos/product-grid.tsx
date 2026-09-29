"use client";

import { useMemo } from "react";
import { Clock, Package, Percent, ScanLine, Search, ShoppingBag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { PosCategory, PosProduct } from "@/lib/pos/types";
import { cn, formatRupiah } from "@/lib/utils";

interface ProductGridProps {
  products: PosProduct[];
  categories: PosCategory[];
  activeCategory: string;
  onCategoryChange: (categoryId: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  onAdd: (product: PosProduct) => void;
  /** Products at or below this stock level are flagged. */
  lowStockThreshold?: number;
}

const TYPE_LABEL: Record<PosProduct["type"], string> = {
  SERVICE: "Jasa",
  RETAIL: "Retail",
  CONSUMABLE: "Internal",
};

/** Fast cashier grid: tap a card to push the item into the cart. */
export function ProductGrid({
  products,
  categories,
  activeCategory,
  onCategoryChange,
  search,
  onSearchChange,
  onAdd,
  lowStockThreshold = 5,
}: ProductGridProps) {
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "ALL" || product.categoryId === activeCategory;
      const matchesSearch =
        needle.length === 0 ||
        product.name.toLowerCase().includes(needle) ||
        product.sku.toLowerCase().includes(needle);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, products, search]);

  const visibleCategories = useMemo(
    () =>
      categories.filter((category) =>
        products.some((product) => product.categoryId === category.id),
      ),
    [categories, products],
  );

  /**
   * Barcode scanners type the SKU and press Enter, so an exact SKU match
   * adds the item without a mouse.
   */
  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;

    const needle = search.trim().toLowerCase();
    if (!needle) return;

    const match = products.find((product) => product.sku.toLowerCase() === needle);

    if (match) {
      onAdd(match);
      onSearchChange("");
    }
  }

  return (
    <section className="glass-card space-y-3 sm:space-y-4 p-3 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Cari / scan barcode (SKU + Enter)…"
            className="pl-10"
            aria-label="Cari produk atau layanan"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <ScanLine className="h-3.5 w-3.5" />
          {filtered.length} item tersedia
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-2 no-scrollbar">
        <button
          type="button"
          onClick={() => onCategoryChange("ALL")}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all duration-200 sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm",
            activeCategory === "ALL"
              ? "border-cyan-400/60 bg-cyan-400/20 text-slate-900 dark:text-white"
              : "border-white/20 bg-white/10 text-slate-700 hover:bg-white/25 dark:border-white/10 dark:text-slate-200",
          )}
        >
          Semua
        </button>
        {visibleCategories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => onCategoryChange(category.id)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all duration-200 sm:rounded-xl sm:px-4 sm:py-2 sm:text-sm",
              activeCategory === category.id
                ? "border-cyan-400/60 bg-cyan-400/20 text-slate-900 dark:text-white"
                : "border-white/20 bg-white/10 text-slate-700 hover:bg-white/25 dark:border-white/10 dark:text-slate-200",
            )}
          >
            {category.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/25 py-12 text-center dark:border-white/10">
          <ShoppingBag className="h-6 w-6 text-slate-400" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Tidak ada produk yang cocok dengan pencarian ini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 xs:grid-cols-3 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((product) => {
            const isLowStock =
              product.stockQty !== null && product.stockQty <= lowStockThreshold;
            const isOutOfStock = product.stockQty !== null && product.stockQty <= 0;

            return (
              <button
                key={product.id}
                type="button"
                onClick={() => onAdd(product)}
                disabled={isOutOfStock}
                className={cn(
                  "glass-card group flex h-full flex-col gap-1.5 p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20 dark:hover:bg-white/5 sm:gap-2 sm:p-3.5",
                  isOutOfStock && "cursor-not-allowed opacity-50",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold leading-snug text-slate-900 dark:text-white sm:text-sm">
                    {product.name}
                  </span>
                  <Badge variant="glass" className="shrink-0 px-1.5 py-0 text-[10px]">
                    {TYPE_LABEL[product.type]}
                  </Badge>
                </div>

                <p className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {product.sku} · {product.categoryName}
                </p>

                <div className="mt-auto flex items-end justify-between gap-2 pt-1">
                  <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white sm:text-base">
                    {product.type === "CONSUMABLE" && product.retailPrice === 0
                      ? "Internal"
                      : formatRupiah(product.retailPrice)}
                  </span>
                  <span className="flex flex-col items-end gap-1 text-[10px] text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Percent className="h-3 w-3" />
                      komisi {product.commissionRate}%
                    </span>
                    {product.durationMinutes > 0 ? (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {product.durationMinutes} mnt
                      </span>
                    ) : null}
                    {product.stockQty !== null ? (
                      <span
                        className={cn(
                          "flex items-center gap-1",
                          isLowStock && "font-semibold text-amber-600 dark:text-amber-300",
                        )}
                      >
                        <Package className="h-3 w-3" />
                        stok {product.stockQty}
                      </span>
                    ) : null}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
