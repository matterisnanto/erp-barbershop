import type { UserRole } from "@/lib/auth/rbac";

/**
 * View models shared between the server (Supabase rows) and the client shell.
 * Keeping them separate from the raw table rows means the UI never depends on
 * column names, so Phase 3+ can reshape queries freely.
 */

export interface WorkspaceBranch {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  openHours: string;
  isOpen: boolean;
  /** Geofencing anchor: staff must be within `radiusMeters` of this point. */
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export interface WorkspaceUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  branchId: string | null;
  initials: string;
}

/** Where the data on screen came from, surfaced in the header badge. */
export type DataSource = "supabase" | "demo";
