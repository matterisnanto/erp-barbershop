"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { UserRole } from "@/lib/auth/rbac";
import { roleLabel } from "@/lib/auth/rbac";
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
  /** Override the user role at runtime (demo mode only). */
  setUserRole: (role: UserRole) => void;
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
  user: initialUser,
  branches,
  dataSource,
  children,
}: WorkspaceProviderProps) {
  const [activeBranchId, setActiveBranchId] = useState(
    initialUser.branchId ?? branches[0]?.id ?? "",
  );

  // Runtime role override — only effective in demo mode.
  const [overrideRole, setOverrideRole] = useState<UserRole | null>(null);

  const setUserRole = useCallback((role: UserRole) => {
    setOverrideRole(role);
  }, []);

  const user = useMemo<WorkspaceUser>(() => {
    if (!overrideRole) return initialUser;
    return {
      ...initialUser,
      role: overrideRole,
      roleLabel: roleLabel(overrideRole),
    };
  }, [initialUser, overrideRole]);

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
      setUserRole,
    };
  }, [activeBranchId, branches, dataSource, user, setUserRole]);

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
