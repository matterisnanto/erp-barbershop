"use client";

import { useCallback, useState } from "react";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { usePinPolicy } from "@/lib/pin-policy/hooks";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useToast } from "@/components/ui/toaster";
import { PIN_ROLE_LEVEL_LABELS } from "@/lib/pin-policy/types";
import type { PinRoleLevel } from "@/lib/pin-policy/types";

interface PinGateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The policy action ID to check (e.g. "pos_void", "stock_opname_adjust"). */
  actionId: string;
  /** Human-readable action label shown in the modal. */
  actionLabel: string;
  /** Callback fired when PIN is authorized. */
  onAuthorized: (authorizedByRole?: string) => void;
  /** Optional: snapshot of data changes for audit log. */
  payloadChanges?: string;
}

/**
 * Policy-aware wrapper around SupervisorPinModal.
 *
 * - Checks whether PIN is required for `actionId` via `usePinPolicy`.
 * - If not required, calls `onAuthorized()` immediately (used by components
 *   that gate on the boolean before rendering this modal).
 * - Validates PIN role against the configured minimum role level.
 * - Records audit log on successful authorization.
 */
export function PinGateModal({
  open,
  onOpenChange,
  actionId,
  actionLabel,
  onAuthorized,
  payloadChanges,
}: PinGateModalProps) {
  const { isPinRequired, getMinRole, recordAudit } = usePinPolicy();
  const { user } = useWorkspace();
  const { toast } = useToast();
  const [effectiveMinRole, setEffectiveMinRole] = useState<PinRoleLevel>("BRANCH_MANAGER");

  const pinRequired = isPinRequired(actionId);

  // Track which minRole applies when modal opens
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setEffectiveMinRole(getMinRole(actionId));
      }
      onOpenChange(nextOpen);
    },
    [actionId, getMinRole, onOpenChange],
  );

  const handleAuthorized = useCallback(() => {
    recordAudit({
      actionId,
      actionLabel,
      performedBy: user.name,
      performedByRole: user.role,
      authorizedBy: `PIN Otorisasi (${PIN_ROLE_LEVEL_LABELS[effectiveMinRole]})`,
      authorizedByRole: user.role, // the authorizer's role is validated by modal
      payloadChanges: payloadChanges ?? "",
    });
    toast(`${actionLabel} berhasil diotorisasi.`, "success");
    onAuthorized(user.role);
  }, [actionId, actionLabel, effectiveMinRole, onAuthorized, payloadChanges, recordAudit, toast, user.name, user.role]);

  // If PIN not required for this action, just render nothing
  if (!pinRequired) return null;

  return (
    <SupervisorPinModal
      open={open}
      onOpenChange={handleOpenChange}
      actionId={actionId}
      actionLabel={actionLabel}
      onAuthorized={handleAuthorized}
    />
  );
}

/**
 * Hook for components that need to gate actions behind PIN policy.
 * Returns `requestPinGate` which decides whether to open the modal or run directly.
 */
export function usePinGate() {
  const { isPinRequired, getMinRole, recordAudit } = usePinPolicy();
  const { user } = useWorkspace();
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [currentActionId, setCurrentActionId] = useState("");
  const [currentActionLabel, setCurrentActionLabel] = useState("");
  const [currentPayload, setCurrentPayload] = useState("");

  const requestPinGate = useCallback(
    (actionId: string, actionLabel: string, callback: () => void, payloadChanges?: string) => {
      if (isPinRequired(actionId)) {
        setCurrentActionId(actionId);
        setCurrentActionLabel(actionLabel);
        setCurrentPayload(payloadChanges ?? "");
        setPendingAction(() => callback);
        setPinOpen(true);
      } else {
        // No PIN needed, execute directly
        callback();
      }
    },
    [isPinRequired],
  );

  const handleAuthorized = useCallback(() => {
    recordAudit({
      actionId: currentActionId,
      actionLabel: currentActionLabel,
      performedBy: user.name,
      performedByRole: user.role,
      authorizedBy: `PIN Otorisasi (${PIN_ROLE_LEVEL_LABELS[getMinRole(currentActionId)]})`,
      authorizedByRole: user.role,
      payloadChanges: currentPayload,
    });
    pendingAction?.();
    setPendingAction(null);
  }, [currentActionId, currentActionLabel, currentPayload, getMinRole, pendingAction, recordAudit, user.name, user.role]);

  return {
    pinOpen,
    setPinOpen: (v: boolean) => { setPinOpen(v); if (!v) setPendingAction(null); },
    currentActionId,
    currentActionLabel,
    pendingAction,
    requestPinGate,
    handleAuthorized,
  };
}
