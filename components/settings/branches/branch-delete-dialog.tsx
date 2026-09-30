"use client";

import React from "react";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import type { Branch } from "@/lib/mock-data";

interface Props {
  delTarget: Branch | null;
  onOpenChange: (open: boolean) => void;
  onDeleteWithPin: () => void;
}

export function BranchDeleteDialog({ delTarget, onOpenChange, onDeleteWithPin }: Props) {
  return (
    <Dialog open={!!delTarget} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-md rounded-2xl p-4 sm:p-6 glass-card border border-white/20 dark:border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400 text-base font-bold">
            <AlertTriangle className="h-5 w-5" /> Hapus Cabang Ini?
          </DialogTitle>
        </DialogHeader>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Anda yakin ingin menghapus data cabang <strong className="text-slate-900 dark:text-white">&ldquo;{delTarget?.name}&rdquo;</strong>?
          Tindakan ini memerlukan otorisasi PIN supervisor.
        </p>
        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <DialogClose asChild><Button variant="ghost" className="text-xs">Batal</Button></DialogClose>
          <Button variant="destructive" onClick={onDeleteWithPin} className="text-xs font-semibold">
            <ShieldCheck className="mr-1.5 h-4 w-4" /> PIN & Hapus
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}