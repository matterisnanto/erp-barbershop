"use client";

import { useState } from "react";
import { TransactionHistory } from "@/components/pos/transaction-history";
import type { LocalTransaction } from "@/lib/pos/types";

export default function TransactionsPage() {
  const [transactions] = useState<LocalTransaction[]>([]);

  return (
    <div className="space-y-4">
      <TransactionHistory
        transactions={transactions}
        canVoidOnline={false}
        isOnline={true}
        onVoid={() => {}}
        onRefund={() => {}}
        onReprint={() => {}}
      />
    </div>
  );
}
