"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { branches, currentUser, type Branch } from "@/lib/mock-data";

interface BranchContextValue {
  branches: Branch[];
  activeBranch: Branch;
  activeBranchId: string;
  setActiveBranchId: (branchId: string) => void;
}

const BranchContext = createContext<BranchContextValue | null>(null);

/**
 * Holds the active branch for the whole dashboard shell.
 * Phase 2 will rehydrate this from the signed-in Supabase user profile.
 */
export function BranchProvider({ children }: { children: ReactNode }) {
  const [activeBranchId, setActiveBranchId] = useState(currentUser.branchId);

  const value = useMemo<BranchContextValue>(() => {
    const activeBranch =
      branches.find((branch) => branch.id === activeBranchId) ?? branches[0];

    return {
      branches,
      activeBranch,
      activeBranchId: activeBranch.id,
      setActiveBranchId,
    };
  }, [activeBranchId]);

  return (
    <BranchContext.Provider value={value}>{children}</BranchContext.Provider>
  );
}

export function useBranch() {
  const context = useContext(BranchContext);

  if (!context) {
    throw new Error("useBranch must be used inside a BranchProvider");
  }

  return context;
}
