import "server-only";

import { isUserRole, roleLabel, type UserRole } from "@/lib/auth/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { WorkspaceBranch, WorkspaceUser } from "@/lib/types/workspace";

interface ProfileRow {
  id: string;
  full_name: string;
  role: unknown;
  branch_id: string | null;
  is_active: boolean;
}

interface BranchRow {
  id: string;
  name: string;
  city: string | null;
  address: string;
  phone: string | null;
  open_time: string | null;
  close_time: string | null;
  is_active: boolean;
  latitude: number | string;
  longitude: number | string;
  radius_meters: number;
}

export interface SessionContext {
  user: WorkspaceUser;
  branches: WorkspaceBranch[];
}

export function initialsFromName(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) return "BX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function toOpenHours(openTime: string | null, closeTime: string | null): string {
  const open = openTime ? openTime.slice(0, 5) : "09:00";
  const close = closeTime ? closeTime.slice(0, 5) : "21:00";

  return `${open} – ${close}`;
}

function toWorkspaceBranch(row: BranchRow): WorkspaceBranch {
  return {
    id: row.id,
    name: row.name,
    city: row.city ?? "",
    address: row.address,
    phone: row.phone ?? "",
    openHours: toOpenHours(row.open_time, row.close_time),
    isOpen: row.is_active,
    // `numeric` columns arrive as strings from PostgREST.
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    radiusMeters: row.radius_meters,
  };
}

/**
 * Reads the signed-in staff profile plus every branch they may see (RLS
 * already restricts the branch list, so no extra filtering is needed).
 *
 * Returns `null` in demo mode or when there is no session — callers fall back
 * to the mock fixtures so the shell always renders.
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = createSupabaseServerClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profileData } = await supabase
      .from("users")
      .select("id, full_name, role, branch_id, is_active")
      .eq("id", user.id)
      .maybeSingle<ProfileRow>();

    if (!profileData || !profileData.is_active) return null;

    const role: UserRole = isUserRole(profileData.role)
      ? profileData.role
      : "BARBER";

    const { data: branchRows } = await supabase
      .from("branches")
      .select(
        "id, name, city, address, phone, open_time, close_time, is_active, latitude, longitude, radius_meters",
      )
      .order("name")
      .returns<BranchRow[]>();

    const branches = (branchRows ?? []).map(toWorkspaceBranch);

    const profile: WorkspaceUser = {
      id: profileData.id,
      name: profileData.full_name,
      email: user.email ?? "",
      role,
      roleLabel: roleLabel(role),
      branchId: profileData.branch_id,
      initials: initialsFromName(profileData.full_name),
    };

    return { user: profile, branches };
  } catch {
    // Never let a backend hiccup take down the shell.
    return null;
  }
}

/** Convenience wrapper for Server Actions that only need the role. */
export async function getSessionRole(): Promise<UserRole | null> {
  const context = await getSessionContext();

  return context?.user.role ?? null;
}
