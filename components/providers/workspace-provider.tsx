"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { UserRole, MenuModule, PermissionMatrix, ActionPermissionMatrix } from "@/lib/auth/rbac";
import { ROLE_LABELS, DEFAULT_PERMISSIONS, USER_ROLES, DEFAULT_ACTION_PERMISSIONS } from "@/lib/auth/rbac";
import type {
  DataSource,
  WorkspaceBranch,
  WorkspaceUser,
} from "@/lib/types/workspace";

/** A custom role definition managed by the admin. */
export interface CustomRole {
  id: string;
  name: string;
  label: string;
  permissions: MenuModule[];
  actionPermissions: string[];
}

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
  /** Full permission matrix (built-in + custom roles). */
  permissionMatrix: PermissionMatrix;
  /** Replace the entire permission matrix. */
  setPermissionMatrix: (matrix: PermissionMatrix) => void;
  /** Update permissions for a single role. */
  setRolePermissions: (roleKey: string, modules: MenuModule[]) => void;
  /** Full action permission matrix (built-in + custom roles). */
  actionPermissionMatrix: ActionPermissionMatrix;
  /** Replace the entire action permission matrix. */
  setActionPermissionMatrix: (matrix: ActionPermissionMatrix) => void;
  /** Update action permissions for a single role. */
  setRoleActionPermissions: (roleKey: string, actionIds: string[]) => void;
  /** Custom roles added by the admin. */
  customRoles: CustomRole[];
  /** Add a new custom role. */
  addCustomRole: (role: Omit<CustomRole, "id">) => void;
  /** Update an existing custom role. */
  updateCustomRole: (id: string, data: Partial<CustomRole>) => void;
  /** Delete a custom role (only non-protected). */
  deleteCustomRole: (id: string) => void;
  /** Get all role keys (built-in + custom). */
  allRoleKeys: string[];
  /** Get label for any role key. */
  getRoleLabel: (key: string) => string;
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

  // ─── Permission Matrix state ────────────────────────────────────────
  const [permissionMatrix, setPermissionMatrixState] =
    useState<PermissionMatrix>(() => ({ ...DEFAULT_PERMISSIONS }));

  const setPermissionMatrix = useCallback((matrix: PermissionMatrix) => {
    setPermissionMatrixState(matrix);
  }, []);

  const setRolePermissions = useCallback(
    (roleKey: string, modules: MenuModule[]) => {
      setPermissionMatrixState((prev) => ({ ...prev, [roleKey]: modules }));
    },
    [],
  );

  // ─── Action Permission Matrix state ──────────────────────────────────
  const [actionPermissionMatrix, setActionPermissionMatrixState] =
    useState<ActionPermissionMatrix>({ ...DEFAULT_ACTION_PERMISSIONS });

  const setActionPermissionMatrix = useCallback((matrix: ActionPermissionMatrix) => {
    setActionPermissionMatrixState(matrix);
  }, []);

  const setRoleActionPermissions = useCallback(
    (roleKey: string, actionIds: string[]) => {
      setActionPermissionMatrixState((prev) => ({ ...prev, [roleKey]: actionIds }));
    },
    [],
  );

  // ─── Custom Roles state ─────────────────────────────────────────────
  const [customRoles, setCustomRoles] = useState<CustomRole[]>([]);

  const addCustomRole = useCallback(
    (role: Omit<CustomRole, "id">) => {
      const id = `custom_${Date.now()}`;
      const newRole: CustomRole = { ...role, id };
      setCustomRoles((prev) => [...prev, newRole]);
      setPermissionMatrixState((prev) => ({
        ...prev,
        [id]: role.permissions,
      }));
      setActionPermissionMatrixState((prev) => ({
        ...prev,
        [id]: role.actionPermissions ?? [],
      }));
    },
    [],
  );

  const updateCustomRole = useCallback(
    (id: string, data: Partial<CustomRole>) => {
      setCustomRoles((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...data } : r)),
      );
      if (data.permissions) {
        setPermissionMatrixState((prev) => ({
          ...prev,
          [id]: data.permissions!,
        }));
      }
    },
    [],
  );

  const deleteCustomRole = useCallback((id: string) => {
    setCustomRoles((prev) => prev.filter((r) => r.id !== id));
    setPermissionMatrixState((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setActionPermissionMatrixState((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const allRoleKeys = useMemo(() => {
    return [
      ...USER_ROLES as readonly string[],
      ...customRoles.map((r) => r.id),
    ];
  }, [customRoles]);

  const getRoleLabel = useCallback(
    (key: string): string => {
      const builtIn = ROLE_LABELS[key as UserRole];
      if (builtIn) return builtIn;
      const custom = customRoles.find((r) => r.id === key);
      return custom?.label ?? key;
    },
    [customRoles],
  );

  const user = useMemo<WorkspaceUser>(() => {
    if (!overrideRole) return initialUser;
    return {
      ...initialUser,
      role: overrideRole,
      roleLabel: getRoleLabel(overrideRole),
    };
  }, [initialUser, overrideRole, getRoleLabel]);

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
      permissionMatrix,
      setPermissionMatrix,
      setRolePermissions,
      actionPermissionMatrix,
      setActionPermissionMatrix,
      setRoleActionPermissions,
      customRoles,
      addCustomRole,
      updateCustomRole,
      deleteCustomRole,
      allRoleKeys,
      getRoleLabel,
    };
  }, [
    activeBranchId, branches, dataSource, user, setUserRole,
    permissionMatrix, setPermissionMatrix, setRolePermissions,
    actionPermissionMatrix, setActionPermissionMatrix, setRoleActionPermissions,
    customRoles, addCustomRole, updateCustomRole, deleteCustomRole,
    allRoleKeys, getRoleLabel,
  ]);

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
