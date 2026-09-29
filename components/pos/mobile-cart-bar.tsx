"use client";

import { ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CartTotals } from "@/lib/pos/types";
import { formatRupiah } from "@/lib/utils";

interface MobileCartBarProps {
  totals: CartTotals;
  onTap: () => void;
}

/**
 * Floating bottom bar visible only on mobile (< sm).
 * Shows item count + total + "Bayar" button.
 * Tapping opens the full MobileCartSheet.
 */
export function MobileCartBar({ totals, onTap }: MobileCartBarProps) {
  if (totals.itemCount === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 sm:hidden">
      <div className="mx-2 mb-2 rounded-2xl border border-white/20 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-black/90">
        <button
          type="button"
          onClick={onTap}
          className="flex w-full items-center gap-3"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-500/20">
            <ShoppingCart className="h-5 w-5 text-cyan-400" />
          </span>

          <div className="min-w-0 flex-1 text-left">
            <p className="text-sm font-semibold text-white">
              {totals.itemCount} item
            </p>
            <p className="text-xs text-slate-300">
              Total {formatRupiah(totals.total)}
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            className="h-10 shrink-0 bg-cyan-500 px-4 text-xs font-semibold text-white hover:bg-cyan-400"
            onClick={(e) => {
              e.stopPropagation();
              onTap();
            }}
          >
            Bayar
          </Button>
        </button>
      </div>
    </div>
  );
}
