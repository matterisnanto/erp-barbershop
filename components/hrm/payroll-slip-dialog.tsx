"use client";

import { useCallback, useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { formatRupiah } from "@/lib/utils";

interface PayslipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: {
    name: string; role: string; branch: string; basePay: number;
    commission: number; bonus: number; total: number; tier: string;
  } | null;
  period?: string;
}

type Emp = NonNullable<PayslipDialogProps["employee"]>;

function genHTML(co: string, bName: string, addr: string, per: string, e: Emp): string {
  const d = Math.round(e.total * 0.05), n = e.total - d;
  return `<html><head><style>body{font-family:monospace;max-width:400px;margin:0 auto;padding:16px;font-size:12px}h2,h3{text-align:center;margin:0}h3{font-weight:normal;font-size:11px}.s{border-top:1px dashed #333;margin:8px 0}.r{display:flex;justify-content:space-between;margin:2px 0}.t{font-weight:bold;border-top:1px solid #333;padding-top:4px}</style></head><body><h2>${co}</h2><h3>${bName}</h3><p style="text-align:center;font-size:11px">${addr}</p><div class="s"></div><p style="text-align:center"><b>SLIP GAJI</b><br/>${per}</p><div class="r"><span>Nama</span><span>${e.name}</span></div><div class="r"><span>Jabatan</span><span>${e.role}</span></div><div class="s"></div><div class="r"><span>Gaji Pokok</span><span>${formatRupiah(e.basePay)}</span></div><div class="r"><span>Komisi</span><span>${formatRupiah(e.commission)}</span></div><div class="r"><span>Bonus</span><span>${formatRupiah(e.bonus)}</span></div><div class="r"><span>BPJS</span><span>-${formatRupiah(d)}</span></div><div class="s"></div><div class="r t"><span>GAJI BERSIH</span><span>${formatRupiah(n)}</span></div></body></html>`;
}

export function PayslipDialog({ open, onOpenChange, employee, period }: PayslipDialogProps) {
  const { branches, activeBranch } = useWorkspace();
  const [printing, setPrinting] = useState(false);
  const periodLabel = period || `${new Date().toLocaleString("id-ID", { month: "long" })} ${new Date().getFullYear()}`;
  const branch = branches.find((b) => b.id === activeBranch.id);

  const handlePrint = useCallback(() => {
    if (!employee) return;
    setPrinting(true);
    setTimeout(() => {
      const w = window.open("", "_blank");
      if (w) { w.document.write(genHTML("BarberX Barbershop", branch?.name ?? "", branch?.address ?? "", periodLabel, employee)); w.document.close(); w.print(); }
      setPrinting(false);
    }, 200);
  }, [employee, periodLabel, branch]);

  if (!employee) return null;
  const ded = Math.round(employee.total * 0.05);
  const net = employee.total - ded;

  return (<Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md">
      <DialogHeader><DialogTitle>Slip Gaji - {periodLabel}</DialogTitle></DialogHeader>
      <div className="space-y-3 py-2">
        <div className="rounded-xl bg-white/5 border border-white/15 p-4 text-center space-y-1">
          <p className="text-lg font-bold text-slate-900 dark:text-white">BarberX Barbershop</p>
          <p className="text-[11px] text-slate-500">{branch?.name}</p>
          <div className="my-2 h-px bg-white/15" />
          <p className="text-sm font-semibold text-cyan-600 dark:text-cyan-400">{periodLabel}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div><span className="text-slate-500">Nama: </span><span className="font-semibold text-slate-900 dark:text-white">{employee.name}</span></div>
          <div><span className="text-slate-500">Cabang: </span><span className="text-slate-700 dark:text-slate-300">{employee.branch}</span></div>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px]"><span className="text-slate-500">Gaji Pokok</span><span className="tabular-nums">{formatRupiah(employee.basePay)}</span></div>
          <div className="flex justify-between text-[11px]"><span className="text-slate-500">Komisi</span><span className="tabular-nums text-cyan-600">{formatRupiah(employee.commission)}</span></div>
          <div className="flex justify-between text-[11px]"><span className="text-slate-500">Bonus</span><span className="tabular-nums text-amber-600">{formatRupiah(employee.bonus)}</span></div>
          <div className="h-px bg-white/15" />
          <div className="flex justify-between text-[11px]"><span className="text-slate-500">BPJS (5%)</span><span className="tabular-nums text-red-500">-{formatRupiah(ded)}</span></div>
          <div className="h-px bg-white/15" />
          <div className="flex justify-between text-sm font-bold"><span>Gaji Bersih</span><span className="tabular-nums text-emerald-600">{formatRupiah(net)}</span></div>
        </div>
      </div>
      <DialogFooter>
        <DialogClose asChild><Button variant="ghost">Tutup</Button></DialogClose>
        <Button variant="primary" onClick={handlePrint} disabled={printing}><Printer className="h-3.5 w-3.5 mr-1" /> {printing ? "Mencetak..." : "Cetak Slip"}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>);
}
