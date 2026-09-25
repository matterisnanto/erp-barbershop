"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type {
  DataSource,
  WorkspaceBranch,
  WorkspaceUser,
} from "@/lib/types/workspace";

interface WorkspaceContextValue {
  /** Signed-in staff member (real session, or the demo fixture). */
  user: WorkspaceUser;
  /** Branches the user may see — already filtered by Supabase RLS. */
  branches: WorkspaceBranch[];
  activeBranch: WorkspaceBranch;
  activeBranchId: string;
  setActiveBranchId: (branchId: string) => void;
  /** "supabase" when a real backend answered, "demo" for fixtures. */
  dataSource: DataSource;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

/** Placeholder used when no branch exists yet (fresh database). */
const NO_BRANCH: WorkspaceBranch = {
  id: "",
  name: "Belum ada cabang",
  city: "",
  address: "Tambahkan cabang pada menu Pengaturan → Cabang & Outlet.",
  phone: "",
  openHours: "—",
  isOpen: false,
  // Jakarta's Monas: a stable placeholder so the geofence screen has a target
  // to render instead of crashing on a branch-less database.
  latitude: -6.1754,
  longitude: 106.8272,
  radiusMeters: 50,
};

interface WorkspaceProviderProps {
  user: WorkspaceUser;
  branches: WorkspaceBranch[];
  dataSource: DataSource;
  children: ReactNode;
}

/**
 * Holds the active branch for the whole dashboard shell. The server passes in
 * either the Supabase session or the demo fixtures, so every child component
 * can stay backend-agnostic.
 */
export function WorkspaceProvider({
  user,
  branches,
  dataSource,
  children,
}: WorkspaceProviderProps) {
  const [activeBranchId, setActiveBranchId] = useState(
    user.branchId ?? branches[0]?.id ?? "",
  );

  const value = useMemo<WorkspaceContextValue>(() => {
    const activeBranch =
      branches.find((branch) => branch.id === activeBranchId) ??
      branches[0] ??
      NO_BRANCH;

    return {
      user,
      branches,
      activeBranch,
      activeBranchId: activeBranch.id,
      setActiveBranchId,
      dataSource,
    };
  }, [activeBranchId, branches, dataSource, user]);

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error("useWorkspace must be used inside a WorkspaceProvider");
  }

  return context;
}
