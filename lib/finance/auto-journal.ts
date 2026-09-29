/**
 * Auto-Journal posting engine. Every POS sale, PO receipt, payroll run,
 * and asset depreciation produces a balanced double-entry journal.
 * Account codes follow the seeded CoA (lib/finance/demo.ts).
 */
import type { CoAItem, JournalEntry, JournalLine, JournalSource } from "@/lib/finance/types";

let _lineSeq = 0;
const nextLineId = () => `jl-${Date.now()}-${++_lineSeq}`;
const nextJournalId = () => `je-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const buildEntryNumber = (s: JournalSource) => `${s.replace(/_/g, "")}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(Math.floor(Math.random() * 900) + 100)}`;

function findAccount(accounts: CoAItem[], code: string): CoAItem {
  const a = accounts.find((acc) => acc.code === code);
  if (!a) throw new Error(`Auto-journal: account ${code} not found in CoA.`);
  return a;
}

function makeLine(jid: string, a: CoAItem, dr: number, cr: number, desc: string | null = null): JournalLine {
  return { id: nextLineId(), journalEntryId: jid, accountId: a.id, accountCode: a.code, accountName: a.name, debit: dr, credit: cr, description: desc };
}

function assemble(source: JournalSource, branchId: string, desc: string, lines: JournalLine[], ref: string | null = null, by = "system"): JournalEntry {
  const id = nextJournalId();
  const td = lines.reduce((s, l) => s + l.debit, 0);
  const tc = lines.reduce((s, l) => s + l.credit, 0);
  return { id, entryNumber: buildEntryNumber(source), date: new Date().toISOString().slice(0, 10), source, status: "POSTED", description: desc, reference: ref, branchId, totalDebit: td, totalCredit: tc, isBalanced: td === tc, createdBy: by, lines: lines.map((l) => ({ ...l, journalEntryId: id })) };
}

// CoA codes (matches lib/finance/demo.ts seed)
const COA = {
  KAS_BANK: "1-1000", PERSEDIAAN: "1-2000",
  AKUM_PENYUSUTAN: "1-4100", HUTANG_USAHA: "2-1000", HUTANG_PAJAK: "2-2000",
  PENDAPATAN_SERVIS: "4-1000", PENDAPATAN_PRODUK: "4-2000",
  HPP_PRODUK: "5-1000", BEBAN_GAJI: "6-1000", BEBAN_PENYUSUTAN: "6-4000",
  BEBAN_LAIN: "6-9000",
} as const;

// ── Input Types ──────────────────────────────────────────────────────────────
export interface POS_Sale_Input {
  branchId: string; serviceRevenue: number; productRevenue: number;
  taxAmount: number; discountAmount: number; netRevenue: number;
  totalCollected: number; reference: string; createdBy: string;
}
export interface PURCHASE_ORDER_Input {
  branchId: string; totalAmount: number; payableAmount: number;
  reference: string; createdBy: string;
}
export interface PURCHASE_RETURN_Input {
  branchId: string; totalAmount: number; payableReduction: number;
  reference: string; createdBy: string;
}
export interface PAYROLL_Input {
  branchId: string; baseSalaryTotal: number; commissionTotal: number;
  bonusTotal: number; netPayroll: number; period: string; createdBy: string;
}
export interface ASSET_DEPRECIATION_Input {
  branchId: string; assetId: string; assetName: string;
  depreciationAmount: number; period: string; createdBy: string;
}

// ── Posting Functions ────────────────────────────────────────────────────────

export function postPOSSale(acc: CoAItem[], input: POS_Sale_Input): JournalEntry {
  const { branchId, serviceRevenue, productRevenue, taxAmount, discountAmount, totalCollected, reference, createdBy } = input;
  const L: JournalLine[] = [makeLine("", findAccount(acc, COA.KAS_BANK), totalCollected, 0, "Penerimaan kas POS")];
  if (productRevenue > 0) { L.push(makeLine("", findAccount(acc, COA.HPP_PRODUK), productRevenue, 0, "HPP produk")); }
  if (serviceRevenue > 0) { L.push(makeLine("", findAccount(acc, COA.PENDAPATAN_SERVIS), 0, serviceRevenue, "Pendapatan servis")); }
  if (productRevenue > 0) { L.push(makeLine("", findAccount(acc, COA.PENDAPATAN_PRODUK), 0, productRevenue, "Pendapatan produk")); }
  if (productRevenue > 0) { L.push(makeLine("", findAccount(acc, COA.PERSEDIAAN), 0, productRevenue, "Pengurangan persediaan")); }
  if (taxAmount > 0) { L.push(makeLine("", findAccount(acc, COA.HUTANG_PAJAK), 0, taxAmount, "Pajak PB1")); }
  if (discountAmount > 0) { L.push(makeLine("", findAccount(acc, COA.BEBAN_LAIN), discountAmount, 0, "Diskon")); }
  return assemble("POS_SALE", branchId, `Penjualan POS - ${reference}`, L, reference, createdBy);
}

export function postPurchaseOrder(acc: CoAItem[], input: PURCHASE_ORDER_Input): JournalEntry {
  const { branchId, totalAmount, payableAmount, reference, createdBy } = input;
  return assemble("PURCHASE_ORDER", branchId, `PO - ${reference}`, [
    makeLine("", findAccount(acc, COA.PERSEDIAAN), totalAmount, 0, "Penerimaan barang"),
    makeLine("", findAccount(acc, COA.HUTANG_USAHA), 0, payableAmount, "Hutang vendor"),
  ], reference, createdBy);
}

export function postPurchaseReturn(acc: CoAItem[], input: PURCHASE_RETURN_Input): JournalEntry {
  const { branchId, totalAmount, payableReduction, reference, createdBy } = input;
  return assemble("PURCHASE_RETURN", branchId, `Retur - ${reference}`, [
    makeLine("", findAccount(acc, COA.HUTANG_USAHA), payableReduction, 0, "Pengurangan hutang"),
    makeLine("", findAccount(acc, COA.PERSEDIAAN), 0, totalAmount, "Retur persediaan"),
  ], reference, createdBy);
}

export function postPayroll(acc: CoAItem[], input: PAYROLL_Input): JournalEntry {
  const { branchId, baseSalaryTotal, commissionTotal, bonusTotal, period, createdBy } = input;
  const total = baseSalaryTotal + commissionTotal + bonusTotal;
  const L: JournalLine[] = [makeLine("", findAccount(acc, COA.BEBAN_GAJI), baseSalaryTotal, 0, `Gaji ${period}`)];
  if (commissionTotal > 0) { L.push(makeLine("", findAccount(acc, COA.BEBAN_GAJI), commissionTotal, 0, `Komisi ${period}`)); }
  if (bonusTotal > 0) { L.push(makeLine("", findAccount(acc, COA.BEBAN_GAJI), bonusTotal, 0, `Bonus ${period}`)); }
  L.push(makeLine("", findAccount(acc, COA.KAS_BANK), 0, total, `Bayar payroll ${period}`));
  return assemble("PAYROLL", branchId, `Payroll ${period}`, L, `PAYROLL-${period}`, createdBy);
}

export function postAssetDepreciation(acc: CoAItem[], input: ASSET_DEPRECIATION_Input): JournalEntry {
  const { branchId, assetName, depreciationAmount, period, createdBy } = input;
  return assemble("ASSET_DEPRECIATION", branchId, `Penyusutan ${assetName} - ${period}`, [
    makeLine("", findAccount(acc, COA.BEBAN_PENYUSUTAN), depreciationAmount, 0, `Penyusutan ${assetName}`),
    makeLine("", findAccount(acc, COA.AKUM_PENYUSUTAN), 0, depreciationAmount, `Akum penyusutan ${assetName}`),
  ], `DEPR-${period}`, createdBy);
}

// ── Unified Dispatcher ───────────────────────────────────────────────────────

export type AutoJournalInput =
  | { type: "POS_SALE"; data: POS_Sale_Input }
  | { type: "PURCHASE_ORDER"; data: PURCHASE_ORDER_Input }
  | { type: "PURCHASE_RETURN"; data: PURCHASE_RETURN_Input }
  | { type: "PAYROLL"; data: PAYROLL_Input }
  | { type: "ASSET_DEPRECIATION"; data: ASSET_DEPRECIATION_Input };

export function postAutoJournal(acc: CoAItem[], input: AutoJournalInput): JournalEntry {
  switch (input.type) {
    case "POS_SALE": return postPOSSale(acc, input.data);
    case "PURCHASE_ORDER": return postPurchaseOrder(acc, input.data);
    case "PURCHASE_RETURN": return postPurchaseReturn(acc, input.data);
    case "PAYROLL": return postPayroll(acc, input.data);
    case "ASSET_DEPRECIATION": return postAssetDepreciation(acc, input.data);
  }
}

export function validateCoAAccounts(acc: CoAItem[]): string[] {
  const req = Object.values(COA);
  const ex = new Set(acc.map((a) => a.code));
  return req.filter((c) => !ex.has(c));
}
