"use client";

import { BookOpenCheck, Scale, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { JournalPreview } from "@/lib/supply-chain/types";
import { formatRupiah } from "@/lib/utils";

interface JournalPreviewCardProps {
  preview: JournalPreview | null;
  /** Shown instead of the table while the entry does not exist yet. */
  emptyMessage?: string;
  isPosted?: boolean;
}

/**
 * The double entry a supply chain action produces.
 *
 * Shown *before* approval on purpose: a manager should see the debit and credit
 * they are about to create. When the return has already been approved this is
 * the entry the database actually posted, read back from `journal_entries`.
 */
export function JournalPreviewCard({
  preview,
  emptyMessage = "Jurnal akan dibuat otomatis saat retur disetujui.",
  isPosted = false,
}: JournalPreviewCardProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 dark:border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">
          <BookOpenCheck className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
          Jurnal Otomatis
        </h4>
        {preview ? (
          <Badge variant={preview.isBalanced ? "success" : "danger"}>
            <Scale className="h-3 w-3" />
            {preview.isBalanced ? "Balance" : "Tidak balance"}
          </Badge>
        ) : (
          <Badge variant="glass">{isPosted ? "Belum diposting" : "Otomatis"}</Badge>
        )}
      </div>

      {preview ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="pb-1.5 pr-2 font-medium">Akun</th>
                  <th className="pb-1.5 px-2 text-right font-medium">Debit</th>
                  <th className="pb-1.5 pl-2 text-right font-medium">Kredit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {preview.lines.map((line) => (
                  <tr key={`${line.accountCode}-${line.debit}-${line.credit}`}>
                    <td className="py-2 pr-2">
                      <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-300">
                        {line.accountCode}
                      </span>
                      <span className="ml-2 text-slate-700 dark:text-slate-200">
                        {line.accountName}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-slate-900 dark:text-white">
                      {line.debit > 0 ? formatRupiah(line.debit) : "—"}
                    </td>
                    <td className="py-2 pl-2 text-right tabular-nums text-slate-900 dark:text-white">
                      {line.credit > 0 ? formatRupiah(line.credit) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-white/20 text-xs font-semibold">
                  <td className="py-2 pr-2 text-slate-700 dark:text-slate-200">
                    Total
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums text-slate-900 dark:text-white">
                    {formatRupiah(preview.totalDebit)}
                  </td>
                  <td className="py-2 pl-2 text-right tabular-nums text-slate-900 dark:text-white">
                    {formatRupiah(preview.totalCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {preview.description}
            {preview.reference ? ` · ref ${preview.reference}` : ""}
          </p>
        </>
      ) : (
        <p className="flex items-start gap-2 rounded-xl border border-dashed border-white/20 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {emptyMessage}
        </p>
      )}
    </div>
  );
}
