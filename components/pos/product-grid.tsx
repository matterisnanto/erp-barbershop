"use client";

import { useMemo } from "react";
import { Clock, Package, Plus, ScanLine, Scissors, Search, ShoppingBag } from "lucide-react";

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
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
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
                  "w-full h-full p-2.5 sm:p-3 rounded-xl border bg-card flex flex-col justify-between space-y-2 hover:border-primary transition-all group",
                  isOutOfStock && "cursor-not-allowed opacity-50",
                )}
              >
                {/* Visual / Icon Area */}
                <div className="w-full aspect-square max-h-24 sm:max-h-32 rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                  {product.type === "SERVICE" ? (
                    <Scissors className="h-8 w-8 text-cyan-500/70" />
                  ) : product.type === "RETAIL" ? (
                    <ShoppingBag className="h-8 w-8 text-emerald-500/70" />
                  ) : (
                    <Package className="h-8 w-8 text-amber-500/70" />
                  )}
                </div>

                {/* Title */}
                <span className="text-xs sm:text-sm font-semibold line-clamp-2 min-h-[2.25rem] leading-snug text-slate-900 dark:text-white">
                  {product.name}
                </span>

                {/* Badges */}
                <div className="flex flex-wrap gap-1">
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md font-medium bg-secondary text-secondary-foreground truncate max-w-full">
                    {product.categoryName}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md font-medium bg-secondary text-secondary-foreground truncate max-w-full">
                    {TYPE_LABEL[product.type]}
                  </span>
                </div>

                {/* Price & Add */}
                <div className="pt-1 border-t border-border/50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm font-bold text-primary">
                      {product.type === "CONSUMABLE" && product.retailPrice === 0
                        ? "Internal"
                        : formatRupiah(product.retailPrice)}
                    </span>
                    <span className="grid h-6 w-6 place-items-center rounded-lg bg-primary/10 text-primary opacity-0 transition-opacity group-hover:opacity-100">
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {product.durationMinutes > 0 ? (
                      <span className="flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />
                        {product.durationMinutes} mnt
                      </span>
                    ) : null}
                    {product.stockQty !== null ? (
                      <span
                        className={cn(
                          "flex items-center gap-0.5",
                          isLowStock && "font-semibold text-amber-600 dark:text-amber-300",
                        )}
                      >
                        <Package className="h-3 w-3" />
                        stok {product.stockQty}
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
