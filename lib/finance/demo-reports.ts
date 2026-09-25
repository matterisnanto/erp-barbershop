import type { ProfitLossReport, BalanceSheetReport, CashFlowReport, OpExReport, FinanceKpi } from "@/lib/finance/types";

export const DEMO_PL: ProfitLossReport = {
  period: "September 2026",
  revenue: { title: "Pendapatan", lines: [
    { accountCode: "4-1000", accountName: "Pendapatan Jasa Pangkas", amount: 315200000 },
    { accountCode: "4-1100", accountName: "Pendapatan Jasa Perawatan", amount: 98400000 },
    { accountCode: "4-1200", accountName: "Pendapatan Retail & Produk", amount: 69300000 },
    { accountCode: "4-1300", accountName: "Pendapatan Lain-lain", amount: 0 },
  ], subtotal: 482900000 },
  cogs: { title: "Harga Pokok Penjualan", lines: [
    { accountCode: "5-1000", accountName: "HPP Retail", amount: 45600000 },
    { accountCode: "5-1100", accountName: "HPP Consumable", amount: 21300000 },
  ], subtotal: 66900000 },
  grossProfit: 416000000, grossMargin: 86.1,
  opex: { title: "Beban Operasional", lines: [
    { accountCode: "6-1000", accountName: "Gaji & Upah", amount: 72000000 },
    { accountCode: "6-1100", accountName: "Komisi Barber", amount: 36500000 },
    { accountCode: "6-2000", accountName: "Sewa Tempat", amount: 60000000 },
    { accountCode: "6-2100", accountName: "Listrik & Air", amount: 12000000 },
    { accountCode: "6-2200", accountName: "Internet & Telepon", amount: 4800000 },
    { accountCode: "6-3000", accountName: "Marketing & Iklan", amount: 8500000 },
    { accountCode: "6-4000", accountName: "Perlengkapan & ATK", amount: 3200000 },
    { accountCode: "6-5000", accountName: "Perawatan Peralatan", amount: 2400000 },
    { accountCode: "6-6000", accountName: "Asuransi", amount: 6000000 },
    { accountCode: "6-7000", accountName: "Penyusutan", amount: 5280000 },
    { accountCode: "6-8000", accountName: "Biaya Lain-lain", amount: 1500000 },
  ], subtotal: 212180000 },
  operatingProfit: 203820000, netProfit: 203820000, netMargin: 42.2,
};

export const DEMO_BALANCE_SHEET: BalanceSheetReport = {
  asOf: "30 September 2026",
  assets: [
    { title: "Aset Lancar", items: [
      { accountCode: "1-1100", accountName: "Kas Kecil", amount: 5200000 },
      { accountCode: "1-1200", accountName: "Bank Mandiri", amount: 77250000 },
      { accountCode: "1-1300", accountName: "Persediaan Retail", amount: 18750000 },
      { accountCode: "1-1310", accountName: "Persediaan Consumable", amount: 9450000 },
      { accountCode: "1-1400", accountName: "Piutang Usaha", amount: 3200000 },
    ], subtotal: 113850000 },
    { title: "Aset Tetap", items: [
      { accountCode: "1-5000", accountName: "Peralatan & Aset Tetap", amount: 245000000 },
      { accountCode: "1-5100", accountName: "Akumulasi Penyusutan", amount: -52800000 },
    ], subtotal: 192200000 },
  ],
  totalAssets: 306050000,
  liabilities: [{ title: "Kewajiban Lancar", items: [
    { accountCode: "2-1000", accountName: "Utang Usaha", amount: 12500000 },
    { accountCode: "2-2000", accountName: "Utang Gaji", amount: 8750000 },
    { accountCode: "2-3000", accountName: "Utang Pajak", amount: 4320000 },
    { accountCode: "2-4000", accountName: "Utang Sewa", amount: 15000000 },
  ], subtotal: 40570000 }],
  totalLiabilities: 40570000,
  equity: [{ title: "Ekuitas", items: [
    { accountCode: "3-1000", accountName: "Modal Disetor", amount: 200000000 },
    { accountCode: "3-2000", accountName: "Laba Ditahan", amount: 47450000 },
    { accountCode: "3-3000", accountName: "Laba Tahun Berjalan", amount: 58030000 },
  ], subtotal: 305480000 }],
  totalEquity: 305480000, isBalanced: true,
};

export const DEMO_CASH_FLOW: CashFlowReport = {
  period: "September 2026",
  operating: { title: "Aktivitas Operasional", lines: [
    { label: "Penerimaan pelanggan", amount: 482900000 },
    { label: "Pembayaran supplier", amount: -5800000 },
    { label: "Pembayaran gaji & komisi", amount: -10850000 },
    { label: "Pembayaran sewa", amount: -6000000 },
    { label: "Pembayaran utilitas", amount: -16800000 },
    { label: "Pembayaran marketing", amount: -8500000 },
    { label: "Pembayaran perlengkapan", amount: -3200000 },
    { label: "Pembayaran asuransi", amount: -6000000 },
  ], subtotal: 431750000 },
  investing: { title: "Aktivitas Investasi", lines: [{ label: "Pembelian peralatan", amount: -15000000 }], subtotal: -15000000 },
  financing: { title: "Aktivitas Pendanaan", lines: [], subtotal: 0 },
  netCashFlow: 416750000, beginningBalance: 40700000, endingBalance: 82450000,
};

export const DEMO_OPEX: OpExReport = {
  period: "September 2026",
  lines: [
    { accountCode: "6-1000", accountName: "Gaji & Upah", amount: 72000000, budget: 75000000, variance: 3000000, variancePercent: 4.0 },
    { accountCode: "6-1100", accountName: "Komisi Barber", amount: 36500000, budget: 35000000, variance: -1500000, variancePercent: -4.3 },
    { accountCode: "6-2000", accountName: "Sewa Tempat", amount: 60000000, budget: 60000000, variance: 0, variancePercent: 0 },
    { accountCode: "6-2100", accountName: "Listrik & Air", amount: 12000000, budget: 10000000, variance: -2000000, variancePercent: -20 },
    { accountCode: "6-2200", accountName: "Internet & Telepon", amount: 4800000, budget: 5000000, variance: 200000, variancePercent: 4 },
    { accountCode: "6-3000", accountName: "Marketing & Iklan", amount: 8500000, budget: 8000000, variance: -500000, variancePercent: -6.3 },
    { accountCode: "6-4000", accountName: "Perlengkapan & ATK", amount: 3200000, budget: 3000000, variance: -200000, variancePercent: -6.7 },
    { accountCode: "6-5000", accountName: "Perawatan Peralatan", amount: 2400000, budget: 3000000, variance: 600000, variancePercent: 20 },
    { accountCode: "6-6000", accountName: "Asuransi", amount: 6000000, budget: 6000000, variance: 0, variancePercent: 0 },
    { accountCode: "6-7000", accountName: "Penyusutan", amount: 5280000, budget: 5280000, variance: 0, variancePercent: 0 },
    { accountCode: "6-8000", accountName: "Biaya Lain-lain", amount: 1500000, budget: 2000000, variance: 500000, variancePercent: 25 },
  ],
  totalActual: 212180000, totalBudget: 212280000, totalVariance: -100000,
};

export const DEMO_FINANCE_KPIS: FinanceKpi[] = [
  { label: "Revenue Bersih", value: "Rp 482.900.000", delta: "+12,4%", trend: "up", hint: "Bulan berjalan" },
  { label: "Laba Bersih", value: "Rp 203.820.000", delta: "+8,2%", trend: "up", hint: "Net margin 42,2%" },
  { label: "Arus Kas Bersih", value: "Rp 416.750.000", delta: "+15,1%", trend: "up", hint: "Operasional" },
  { label: "Total Aset", value: "Rp 306.050.000", delta: "+3,5%", trend: "up", hint: "Aset tetap neto" },
];
