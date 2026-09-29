"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { PinAuditLogEntry, PinPolicyConfig, PinRoleLevel } from "./types";
import { DEFAULT_PIN_POLICY, PIN_POLICY_STORAGE_KEY, roleMeetsMinimum } from "./types";
import type { UserRole } from "@/lib/auth/rbac";

interface PinPolicyContextValue {
  /** Full PIN policy config. */
  policy: PinPolicyConfig;
  /** Check whether a given action requires PIN gate. */
  isPinRequired: (actionId: string) => boolean;
  /** Get the minimum role level required for an action's PIN. */
  getMinRole: (actionId: string) => PinRoleLevel;
  /** Check whether a user role meets the minimum role for an action. */
  userCanAuthorize: (userRole: UserRole, actionId: string) => boolean;
  /** Toggle a single action's PIN requirement. */
  toggleAction: (actionId: string, enabled: boolean) => void;
  /** Set the minimum role level for an action. */
  setMinRole: (actionId: string, role: PinRoleLevel) => void;
  /** Replace entire config. */
  setPolicy: (config: PinPolicyConfig) => void;
  /** Reset to defaults. */
  resetPolicy: () => void;
  /** Audit log entries (newest first). */
  auditLog: PinAuditLogEntry[];
  /** Record an audit log entry. */
  recordAudit: (entry: Omit<PinAuditLogEntry, "id" | "timestamp">) => void;
}

const PinPolicyContext = createContext<PinPolicyContextValue | null>(null);

function loadPolicy(): PinPolicyConfig {
  if (typeof window === "undefined") return DEFAULT_PIN_POLICY;
  try {
    const raw = localStorage.getItem(PIN_POLICY_STORAGE_KEY);
    if (!raw) return DEFAULT_PIN_POLICY;
    return { ...DEFAULT_PIN_POLICY, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PIN_POLICY;
  }
}

function savePolicy(config: PinPolicyConfig) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PIN_POLICY_STORAGE_KEY, JSON.stringify(config));
  } catch { /* quota exceeded — silent */ }
}

const AUDIT_LOG_KEY = "barberx_pin_audit_log";

function loadAuditLog(): PinAuditLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(AUDIT_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAuditLog(entries: PinAuditLogEntry[]) {
  if (typeof window === "undefined") return;
  try {
    // Keep last 500 entries
    const trimmed = entries.slice(0, 500);
    localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(trimmed));
  } catch { /* silent */ }
}

export function PinPolicyProvider({ children }: { children: ReactNode }) {
  const [policy, setPolicyState] = useState<PinPolicyConfig>(DEFAULT_PIN_POLICY);
  const [auditLog, setAuditLog] = useState<PinAuditLogEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    setPolicyState(loadPolicy());
    setAuditLog(loadAuditLog());
    setLoaded(true);
  }, []);

  const toggleAction = useCallback((actionId: string, enabled: boolean) => {
    setPolicyState((prev) => {
      const next = { ...prev, [actionId]: { ...prev[actionId], enabled } };
      savePolicy(next);
      return next;
    });
  }, []);

  const setMinRole = useCallback((actionId: string, role: PinRoleLevel) => {
    setPolicyState((prev) => {
      const next = { ...prev, [actionId]: { ...prev[actionId], minRole: role } };
      savePolicy(next);
      return next;
    });
  }, []);

  const setPolicy = useCallback((config: PinPolicyConfig) => {
    setPolicyState(config);
    savePolicy(config);
  }, []);

  const resetPolicy = useCallback(() => {
    setPolicyState(DEFAULT_PIN_POLICY);
    savePolicy(DEFAULT_PIN_POLICY);
  }, []);

  const isPinRequired = useCallback(
    (actionId: string) => {
      const entry = policy[actionId];
      if (!entry) return false;
      return entry.enabled;
    },
    [policy],
  );

  const getMinRole = useCallback(
    (actionId: string): PinRoleLevel => {
      const entry = policy[actionId];
      return entry?.minRole ?? "BRANCH_MANAGER";
    },
    [policy],
  );

  const userCanAuthorize = useCallback(
    (userRole: UserRole, actionId: string) => {
      const minRole = getMinRole(actionId);
      return roleMeetsMinimum(userRole, minRole);
    },
    [getMinRole],
  );

  const recordAudit = useCallback(
    (entry: Omit<PinAuditLogEntry, "id" | "timestamp">) => {
      const full: PinAuditLogEntry = {
        ...entry,
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
      };
      setAuditLog((prev) => {
        const next = [full, ...prev].slice(0, 500);
        saveAuditLog(next);
        return next;
      });
    },
    [],
  );

  const value = useMemo<PinPolicyContextValue>(
    () => ({
      policy, isPinRequired, getMinRole, userCanAuthorize,
      toggleAction, setMinRole, setPolicy, resetPolicy,
      auditLog, recordAudit,
    }),
    [policy, isPinRequired, getMinRole, userCanAuthorize, toggleAction, setMinRole, setPolicy, resetPolicy, auditLog, recordAudit],
  );

  // Don't render children until localStorage is hydrated to avoid flash
  if (!loaded) return null;

  return (
    <PinPolicyContext.Provider value={value}>
      {children}
    </PinPolicyContext.Provider>
  );
}

export function usePinPolicy() {
  const ctx = useContext(PinPolicyContext);
  if (!ctx) throw new Error("usePinPolicy must be used inside a PinPolicyProvider");
  return ctx;
}
