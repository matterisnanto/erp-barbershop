"use client";

import { StockOpnameForm } from "@/components/inventory/stock-opname-form";

export default function StockOpnamePage() {
  return (
    <div className="space-y-4">
      <StockOpnameForm
        open={true}
        onOpenChange={() => {}}
      />
    </div>
  );
}
