"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { SupervisorPinModal } from "@/components/ui/supervisor-pin-modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { hasActionPermission } from "@/lib/auth/rbac";
import type { ServiceReview } from "@/lib/quality-control/types";

interface ManagerResponseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  review: ServiceReview | null;
  onSaved?: () => void;
}

export function ManagerResponseDialog({ open, onOpenChange, review, onSaved }: ManagerResponseDialogProps) {
  const { user, actionPermissionMatrix } = useWorkspace();
  const { toast } = useToast();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [response, setResponse] = useState("");
  const [saving, setSaving] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const handleSave = useCallback(() => {
    if (!(isSuperAdmin || hasActionPermission(user.role, "qc_add", actionPermissionMatrix))) { toast("Tidak memiliki izin.", "error"); return; }
    if (!response.trim()) { toast("Respon wajib diisi.", "error"); return; }
    const doSave = () => {
      setSaving(true);
      setTimeout(() => { toast("Respon manager berhasil disimpan.", "success"); setSaving(false); setResponse(""); onOpenChange(false); onSaved?.(); }, 400);
    };
    if (isSuperAdmin) { doSave(); return; }
    setPendingAction(() => doSave); setPinOpen(true);
  }, [response, isSuperAdmin, user.role, actionPermissionMatrix, toast, onOpenChange, onSaved]);

  return (<>
    <Dialog open={open} onOpenChange={(o) => { if (!o) setResponse(""); onOpenChange(o); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Respon & Tindakan Eskalasi Manager</DialogTitle>
          {review && <p className="text-[11px] text-slate-500">Untuk ulasan {review.customerName} ({review.rating} bintang) - {review.serviceName}</p>}
        </DialogHeader>
        <div className="space-y-3 py-2">
          {review && <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-xs text-slate-700 dark:text-slate-300">&ldquo;{review.comment}&rdquo;</div>}
          <div className="space-y-2"><Label>Respon / Tindakan Manager</Label><Textarea value={response} onChange={(e) => setResponse(e.target.value)} placeholder="Tulis respon atau tindakan yang diambil..." className="min-h-[80px]" /></div>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Batal</Button></DialogClose>
          <Button variant="primary" onClick={handleSave} disabled={saving || !response.trim()}>{saving ? "Menyimpan..." : "Simpan Respon"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <SupervisorPinModal open={pinOpen} onOpenChange={setPinOpen} actionId="qc_manager_response" actionLabel="Respon & Tindakan Eskalasi Manager" onAuthorized={() => { pendingAction?.(); setPendingAction(null); }} />
  </>);
}