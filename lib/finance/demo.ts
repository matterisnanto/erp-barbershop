/**
 * Demo CoA & journal entries for the finance module.
 * Full Chart of Accounts with standard barbershop numbering.
 */
import type { CoAItem, JournalEntry } from "@/lib/finance/types";

export const DEMO_COA: CoAItem[] = [
  { id: "coa-001", code: "1-1000", name: "Kas & Bank", type: "ASSET", subType: "CURRENT_ASSET", parentId: null, balance: 82450000, isActive: true, isBalanceSheet: true },
  { id: "coa-002", code: "1-1100", name: "Kas Kecil", type: "ASSET", subType: "CURRENT_ASSET", parentId: "coa-001", balance: 5200000, isActive: true, isBalanceSheet: true },
  { id: "coa-003", code: "1-1200", name: "Bank Mandiri", type: "ASSET", subType: "CURRENT_ASSET", parentId: "coa-001", balance: 77250000, isActive: true, isBalanceSheet: true },
  { id: "coa-004", code: "1-1300", name: "Persediaan Barang Retail", type: "ASSET", subType: "CURRENT_ASSET", parentId: null, balance: 18750000, isActive: true, isBalanceSheet: true },
  { id: "coa-005", code: "1-1310", name: "Persediaan Consumable", type: "ASSET", subType: "CURRENT_ASSET", parentId: null, balance: 9450000, isActive: true, isBalanceSheet: true },
  { id: "coa-006", code: "1-1400", name: "Piutang Usaha", type: "ASSET", subType: "CURRENT_ASSET", parentId: null, balance: 3200000, isActive: true, isBalanceSheet: true },
  { id: "coa-007", code: "1-5000", name: "Peralatan & Aset Tetap", type: "ASSET", subType: "FIXED_ASSET", parentId: null, balance: 245000000, isActive: true, isBalanceSheet: true },
  { id: "coa-008", code: "1-5100", name: "Akumulasi Penyusutan", type: "ASSET", subType: "ACCUM_DEPRECIATION", parentId: "coa-007", balance: -52800000, isActive: true, isBalanceSheet: true },
  { id: "coa-009", code: "2-1000", name: "Utang Usaha", type: "LIABILITY", subType: "CURRENT_LIABILITY", parentId: null, balance: 12500000, isActive: true, isBalanceSheet: true },
  { id: "coa-010", code: "2-2000", name: "Utang Gaji", type: "LIABILITY", subType: "CURRENT_LIABILITY", parentId: null, balance: 8750000, isActive: true, isBalanceSheet: true },
  { id: "coa-011", code: "2-3000", name: "Utang Pajak (PPN)", type: "LIABILITY", subType: "CURRENT_LIABILITY", parentId: null, balance: 4320000, isActive: true, isBalanceSheet: true },
  { id: "coa-012", code: "2-4000", name: "Utang Sewa", type: "LIABILITY", subType: "CURRENT_LIABILITY", parentId: null, balance: 15000000, isActive: true, isBalanceSheet: true },
  { id: "coa-013", code: "3-1000", name: "Modal Disetor", type: "EQUITY", subType: "EQUITY", parentId: null, balance: 200000000, isActive: true, isBalanceSheet: true },
  { id: "coa-014", code: "3-2000", name: "Laba Ditahan", type: "EQUITY", subType: "EQUITY", parentId: null, balance: 47450000, isActive: true, isBalanceSheet: true },
  { id: "coa-015", code: "3-3000", name: "Laba Tahun Berjalan", type: "EQUITY", subType: "EQUITY", parentId: null, balance: 18030000, isActive: true, isBalanceSheet: true },
  { id: "coa-016", code: "4-1000", name: "Pendapatan Jasa Pangkas", type: "REVENUE", subType: "INCOME", parentId: null, balance: 315200000, isActive: true, isBalanceSheet: false },
  { id: "coa-017", code: "4-1100", name: "Pendapatan Jasa Perawatan", type: "REVENUE", subType: "INCOME", parentId: null, balance: 98400000, isActive: true, isBalanceSheet: false },
  { id: "coa-018", code: "4-1200", name: "Pendapatan Retail & Produk", type: "REVENUE", subType: "INCOME", parentId: null, balance: 69300000, isActive: true, isBalanceSheet: false },
  { id: "coa-019", code: "4-1300", name: "Pendapatan Lain-lain", type: "REVENUE", subType: "INCOME", parentId: null, balance: 0, isActive: true, isBalanceSheet: false },
  { id: "coa-020", code: "5-1000", name: "HPP Retail", type: "COGS", subType: "COST_OF_SALES", parentId: null, balance: 45600000, isActive: true, isBalanceSheet: false },
  { id: "coa-021", code: "5-1100", name: "HPP Consumable", type: "COGS", subType: "COST_OF_SALES", parentId: null, balance: 21300000, isActive: true, isBalanceSheet: false },
  { id: "coa-022", code: "6-1000", name: "Gaji & Upah", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 72000000, isActive: true, isBalanceSheet: false },
  { id: "coa-023", code: "6-1100", name: "Komisi Barber", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 36500000, isActive: true, isBalanceSheet: false },
  { id: "coa-024", code: "6-2000", name: "Sewa Tempat", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 60000000, isActive: true, isBalanceSheet: false },
  { id: "coa-025", code: "6-2100", name: "Listrik & Air", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 12000000, isActive: true, isBalanceSheet: false },
  { id: "coa-026", code: "6-2200", name: "Internet & Telepon", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 4800000, isActive: true, isBalanceSheet: false },
  { id: "coa-027", code: "6-3000", name: "Marketing & Iklan", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 8500000, isActive: true, isBalanceSheet: false },
  { id: "coa-028", code: "6-4000", name: "Perlengkapan & ATK", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 3200000, isActive: true, isBalanceSheet: false },
  { id: "coa-029", code: "6-5000", name: "Perawatan Peralatan", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 2400000, isActive: true, isBalanceSheet: false },
  { id: "coa-030", code: "6-6000", name: "Asuransi", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 6000000, isActive: true, isBalanceSheet: false },
  { id: "coa-031", code: "6-7000", name: "Penyusutan Peralatan", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentId: null, balance: 5280000, isActive: true, isBalanceSheet: false },
  { id: "coa-032", code: "6-8000", name: "Biaya Lain-lain", type: "EXPENSE", subType: "OTHER_EXPENSE", parentId: null, balance: 1500000, isActive: true, isBalanceSheet: false },
];

// ── Journal Entries ──────────────────────────────────────────────────────────

export const DEMO_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: "je-001", entryNumber: "JE-SDM-20260901-0001", date: "2026-09-01T10:30:00.000Z",
    source: "POS_SALE", status: "POSTED", description: "Penjualan kasir #POS-001247",
    reference: "POS-001247", branchId: "br-sudirman", totalDebit: 125000, totalCredit: 125000,
    isBalanced: true, createdBy: "Andi Wijaya",
    lines: [
      { id: "jl-001", journalEntryId: "je-001", accountId: "coa-001", accountCode: "1-1000", accountName: "Kas & Bank", debit: 125000, credit: 0, description: "Penerimaan kas" },
      { id: "jl-002", journalEntryId: "je-001", accountId: "coa-016", accountCode: "4-1000", accountName: "Pendapatan Jasa Pangkas", debit: 0, credit: 85000, description: "Pangkas reguler" },
      { id: "jl-003", journalEntryId: "je-001", accountId: "coa-018", accountCode: "4-1200", accountName: "Pendapatan Retail & Produk", debit: 0, credit: 40000, description: "Penjualan pomade" },
    ],
  },
  {
    id: "je-002", entryNumber: "JE-SDM-20260905-0002", date: "2026-09-05T14:20:00.000Z",
    source: "POS_SALE", status: "POSTED", description: "Penjualan kasir #POS-001289",
    reference: "POS-001289", branchId: "br-sudirman", totalDebit: 210000, totalCredit: 210000,
    isBalanced: true, createdBy: "Andi Wijaya",
    lines: [
      { id: "jl-004", journalEntryId: "je-002", accountId: "coa-001", accountCode: "1-1000", accountName: "Kas & Bank", debit: 210000, credit: 0, description: "Penerimaan kas" },
      { id: "jl-005", journalEntryId: "je-002", accountId: "coa-017", accountCode: "4-1100", accountName: "Pendapatan Jasa Perawatan", debit: 0, credit: 150000, description: "Hair coloring" },
      { id: "jl-006", journalEntryId: "je-002", accountId: "coa-018", accountCode: "4-1200", accountName: "Pendapatan Retail & Produk", debit: 0, credit: 60000, description: "Hair tonic" },
    ],
  },
  {
    id: "je-003", entryNumber: "JE-SDM-20260910-0003", date: "2026-09-10T09:00:00.000Z",
    source: "PURCHASE_ORDER", status: "POSTED", description: "Penerimaan PO-SDM-20260908-0001",
    reference: "PO-SDM-20260908-0001", branchId: "br-sudirman", totalDebit: 5800000, totalCredit: 5800000,
    isBalanced: true, createdBy: "System",
    lines: [
      { id: "jl-007", journalEntryId: "je-003", accountId: "coa-004", accountCode: "1-1300", accountName: "Persediaan Barang Retail", debit: 3800000, credit: 0, description: "100x Pomade Rp38.000" },
      { id: "jl-008", journalEntryId: "je-003", accountId: "coa-005", accountCode: "1-1310", accountName: "Persediaan Consumable", debit: 2000000, credit: 0, description: "Shampoo refill" },
      { id: "jl-009", journalEntryId: "je-003", accountId: "coa-009", accountCode: "2-1000", accountName: "Utang Usaha", debit: 0, credit: 5800000, description: "PT Grooming Supply" },
    ],
  },
  {
    id: "je-004", entryNumber: "JE-SDM-20260915-0004", date: "2026-09-15T11:30:00.000Z",
    source: "PURCHASE_RETURN", status: "POSTED", description: "Retur pembelian RTV-SDM-20260915-0001",
    reference: "DN-202609-0001", branchId: "br-sudirman", totalDebit: 380000, totalCredit: 380000,
    isBalanced: true, createdBy: "Andi Wijaya",
    lines: [
      { id: "jl-010", journalEntryId: "je-004", accountId: "coa-009", accountCode: "2-1000", accountName: "Utang Usaha", debit: 380000, credit: 0, description: "Potong utang vendor" },
      { id: "jl-011", journalEntryId: "je-004", accountId: "coa-004", accountCode: "1-1300", accountName: "Persediaan Barang Retail", debit: 0, credit: 380000, description: "10x Pomade retur" },
    ],
  },
  {
    id: "je-005", entryNumber: "JE-SDM-20260920-0005", date: "2026-09-20T08:00:00.000Z",
    source: "PAYROLL", status: "POSTED", description: "Gaji bulanan September 2026",
    reference: "PAY-202609", branchId: "br-sudirman", totalDebit: 10850000, totalCredit: 10850000,
    isBalanced: true, createdBy: "System",
    lines: [
      { id: "jl-012", journalEntryId: "je-005", accountId: "coa-022", accountCode: "6-1000", accountName: "Gaji & Upah", debit: 7200000, credit: 0, description: "Gaji 4 karyawan" },
      { id: "jl-013", journalEntryId: "je-005", accountId: "coa-023", accountCode: "6-1100", accountName: "Komisi Barber", debit: 3650000, credit: 0, description: "Komisi 3 barber" },
      { id: "jl-014", journalEntryId: "je-005", accountId: "coa-010", accountCode: "2-2000", accountName: "Utang Gaji", debit: 0, credit: 10850000, description: "Belum dibayarkan" },
    ],
  },
];
