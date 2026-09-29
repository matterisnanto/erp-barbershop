"use client";

import { Scissors, Star } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatRupiah, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Customer } from "@/lib/crm/types";
import { DEMO_SERVICE_HISTORY } from "@/lib/crm/demo";

interface ServiceHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
}

export function ServiceHistoryDialog({ open, onOpenChange, customer }: ServiceHistoryDialogProps) {
  const history = DEMO_SERVICE_HISTORY.filter((h) => h.customerId === customer?.id);
  const totalSpent = history.reduce((sum, h) => sum + h.amount, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-md rounded-2xl p-3.5 sm:p-6 max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scissors className="h-5 w-5 text-purple-500" />
            Riwayat Cukur
          </DialogTitle>
        </DialogHeader>
        {customer && (
          <div className="space-y-3 py-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{customer.name}</div>
              <div className="flex items-center justify-between mt-1 text-[11px]">
                <span className="text-slate-500">{history.length} kunjungan tercatat</span>
                <span className="font-bold text-cyan-500">Total: {formatRupiah(totalSpent)}</span>
              </div>
            </div>
            {history.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-400">Belum ada riwayat kunjungan.</div>
            ) : (
              <div className="space-y-2">
                {history.map((entry) => (
                  <div key={entry.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">{entry.service}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {entry.barber} · {entry.branchName}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-cyan-500">{formatRupiah(entry.amount)}</div>
                        <div className="text-[10px] text-slate-500">{formatDate(entry.date)}</div>
                      </div>
                    </div>
                    <div className="mt-1.5 flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={cn("h-3 w-3", i < entry.rating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600")} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="flex justify-end pt-1">
          <DialogClose asChild><Button variant="ghost" size="sm">Tutup</Button></DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}