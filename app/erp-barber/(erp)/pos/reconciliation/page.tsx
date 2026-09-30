"use client";

import { CashReconciliationDialog } from "@/components/pos/cash-reconciliation-dialog";
import { useWorkspace } from "@/components/providers/workspace-provider";

export default function ReconciliationPage() {
  const { activeBranch } = useWorkspace();

  return (
    <div className="space-y-4">
      <CashReconciliationDialog
        open={true}
        onOpenChange={() => {}}
        branchId={activeBranch.id}
        branchName={activeBranch.name}
        shiftDate={new Date().toISOString().slice(0, 10)}
        localExpectedSalesCash={0}
        onSubmitted={() => {}}
      />
    </div>
  );
}
