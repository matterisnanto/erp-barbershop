/**
 * Executive BI Analytics — seed data for Phase 1 demo.
 * Phase 2 replaces with Supabase queries aggregated across branches.
 */

/* ─── KPIs ──────────────────────────────────────────────────────────── */

export interface BiKpi {
  id: string;
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  hint: string;
  color: string; // Tailwind text-color for the value
}

export const BI_KPIS: BiKpi[] = [
  {
    id: "revenue",
    label: "Total Revenue Konsolidasi",
    value: "Rp 482.900.000",
    delta: "+12,4 %",
    trend: "up",
    hint: "Bulan berjalan · 4 cabang aktif",
    color: "text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "gross-margin",
    label: "Gross Margin %",
    value: "68,2 %",
    delta: "+1,8 pp",
    trend: "up",
    hint: "HPP produk retail & consumable",
    color: "text-cyan-600 dark:text-cyan-400",
  },
  {
    id: "aov",
    label: "Average Order Value",
    value: "Rp 96.500",
    delta: "+5,1 %",
    trend: "up",
    hint: "Per transaksi sukses",
    color: "text-violet-600 dark:text-violet-400",
  },
  {
    id: "transactions",
    label: "Total Transaksi",
    value: "5.004",
    delta: "−0,9 %",
    trend: "down",
    hint: "Termasuk penjualan retail",
    color: "text-amber-600 dark:text-amber-400",
  },
];

/* ─── Peak Hours Heatmap (2D Matrix & 1D Legacy) ───────────────────── */

export interface PeakHour {
  hour: string;
  load: number;
}

export interface MatrixCellData {
  day: string;
  dayShort: string;
  hour: string;
  hourEnd: string;
  load: number;
  customers: number;
  transactions: number;
}

export const DAYS_OF_WEEK = [
  { full: "Senin", short: "Sen" },
  { full: "Selasa", short: "Sel" },
  { full: "Rabu", short: "Rab" },
  { full: "Kamis", short: "Kam" },
  { full: "Jumat", short: "Jum" },
  { full: "Sabtu", short: "Sab" },
  { full: "Minggu", short: "Min" },
];

export const OPERATING_HOURS = [
  "08:00", "09:00", "10:00", "11:00", "12:00", "13:00",
  "14:00", "15:00", "16:00", "17:00", "18:00", "19:00",
  "20:00", "21:00",
];

// Helper to generate end hour string (e.g. "08:00" -> "09:00")
const getNextHourStr = (hStr: string) => {
  const h = parseInt(hStr.split(":")[0], 10);
  const nextH = (h + 1).toString().padStart(2, "0");
  return `${nextH}:00`;
};

// Generate realistic load pattern per day and hour
export const HEATMAP_2D_MATRIX: MatrixCellData[] = DAYS_OF_WEEK.flatMap((dayObj, dayIdx) => {
  const isWeekend = dayObj.full === "Sabtu" || dayObj.full === "Minggu";
  const isFriday = dayObj.full === "Jumat";

  return OPERATING_HOURS.map((hour) => {
    const hNum = parseInt(hour.split(":")[0], 10);
    let baseLoad = 10;

    if (isWeekend) {
      if (hNum >= 11 && hNum <= 19) baseLoad = 75 + Math.floor(Math.sin(hNum) * 20);
      else if (hNum >= 9 && hNum <= 20) baseLoad = 50 + Math.floor(Math.sin(hNum) * 15);
      else baseLoad = 25;
    } else if (isFriday) {
      if (hNum >= 16 && hNum <= 20) baseLoad = 85 + Math.floor(Math.sin(hNum) * 10);
      else if (hNum >= 12 && hNum <= 14) baseLoad = 60;
      else if (hNum >= 10 && hNum <= 15) baseLoad = 40;
      else baseLoad = 15;
    } else {
      // Mon-Thu
      if (hNum >= 17 && hNum <= 19) baseLoad = 80 + (dayIdx % 3) * 5;
      else if (hNum >= 12 && hNum <= 13) baseLoad = 55;
      else if (hNum >= 10 && hNum <= 16) baseLoad = 35;
      else baseLoad = 12;
    }

    const load = Math.min(100, Math.max(0, baseLoad));
    const customers = Math.round((load / 100) * 18);
    const transactions = Math.max(0, Math.round(customers * 0.85));

    return {
      day: dayObj.full,
      dayShort: dayObj.short,
      hour,
      hourEnd: getNextHourStr(hour),
      load,
      customers,
      transactions,
    };
  });
});

export const PEAK_HOURS: PeakHour[] = [
  { hour: "08", load: 12 },
  { hour: "09", load: 22 },
  { hour: "10", load: 38 },
  { hour: "11", load: 54 },
  { hour: "12", load: 61 },
  { hour: "13", load: 47 },
  { hour: "14", load: 42 },
  { hour: "15", load: 58 },
  { hour: "16", load: 76 },
  { hour: "17", load: 92 },
  { hour: "18", load: 100 },
  { hour: "19", load: 84 },
  { hour: "20", load: 51 },
  { hour: "21", load: 28 },
];

/* ─── Barber Leaderboard ────────────────────────────────────────────── */

export interface BarberLeader {
  name: string;
  branch: string;
  rating: number;
  totalJobs: number;
  revenue: number;
}

export const BARBER_LEADERS: BarberLeader[] = [
  { name: "Rizky Pratama", branch: "Sudirman", rating: 4.9, totalJobs: 187, revenue: 21_800_000 },
  { name: "Bayu Anggara", branch: "Dago Heritage", rating: 4.9, totalJobs: 172, revenue: 19_400_000 },
  { name: "Agus Setiawan", branch: "Seminyak", rating: 4.8, totalJobs: 165, revenue: 18_900_000 },
  { name: "Fajar Nugroho", branch: "Sudirman", rating: 4.8, totalJobs: 158, revenue: 17_200_000 },
  { name: "Dimas Saputra", branch: "Kemang", rating: 4.7, totalJobs: 143, revenue: 15_600_000 },
];

/* ─── Daily Revenue Trend (last 14 days) ────────────────────────────── */

export interface DailyRevenue {
  date: string;
  label: string;
  revenue: number;
  transactions: number;
}

export const DAILY_REVENUE: DailyRevenue[] = [
  { date: "2026-09-13", label: "Sab", revenue: 14_200_000, transactions: 148 },
  { date: "2026-09-14", label: "Min", revenue: 12_800_000, transactions: 131 },
  { date: "2026-09-15", label: "Sen", revenue: 15_600_000, transactions: 162 },
  { date: "2026-09-16", label: "Sel", revenue: 16_100_000, transactions: 167 },
  { date: "2026-09-17", label: "Rab", revenue: 17_400_000, transactions: 180 },
  { date: "2026-09-18", label: "Kam", revenue: 16_800_000, transactions: 174 },
  { date: "2026-09-19", label: "Jum", revenue: 22_300_000, transactions: 231 },
  { date: "2026-09-20", label: "Sab", revenue: 24_100_000, transactions: 250 },
  { date: "2026-09-21", label: "Min", revenue: 20_500_000, transactions: 213 },
  { date: "2026-09-22", label: "Sen", revenue: 18_900_000, transactions: 196 },
  { date: "2026-09-23", label: "Sel", revenue: 19_200_000, transactions: 199 },
  { date: "2026-09-24", label: "Rab", revenue: 20_800_000, transactions: 216 },
  { date: "2026-09-25", label: "Kam", revenue: 21_600_000, transactions: 224 },
  { date: "2026-09-26", label: "Jum", revenue: 23_400_000, transactions: 243 },
];

/* ─── Weekly Revenue Trend (last 8 weeks) ───────────────────────────── */

export interface WeeklyRevenue {
  week: string;
  label: string;
  revenue: number;
}

export const WEEKLY_REVENUE: WeeklyRevenue[] = [
  { week: "2026-W30", label: "30 Jul", revenue: 82_400_000 },
  { week: "2026-W31", label: "6 Agu", revenue: 88_100_000 },
  { week: "2026-W32", label: "13 Agu", revenue: 91_600_000 },
  { week: "2026-W33", label: "20 Agu", revenue: 87_300_000 },
  { week: "2026-W34", label: "27 Agu", revenue: 95_200_000 },
  { week: "2026-W35", label: "3 Sep", revenue: 102_800_000 },
  { week: "2026-W36", label: "10 Sep", revenue: 108_500_000 },
  { week: "2026-W37", label: "17 Sep", revenue: 114_200_000 },
];

/* ─── Branch Leaderboard Details ─────────────────────────────────────── */

export interface BranchLeaderboardDetail {
  rank: number;
  badge: string;
  branch: string;
  shortName: string;
  status: "BUKA" | "TUTUP";
  revenue: number;
  targetAchievement: number;
  profitMargin: number;
  transactions: number;
  barbersOnDuty: number;
  rating: number;
  aov: number;
}

export const BRANCH_LEADERBOARD_DETAILS: BranchLeaderboardDetail[] = [
  {
    rank: 1,
    badge: "#1 Top Revenue",
    branch: "BarberX Flagship Sudirman",
    shortName: "Sudirman",
    status: "BUKA",
    revenue: 156_400_000,
    targetAchievement: 104.2,
    profitMargin: 41.5,
    transactions: 1620,
    barbersOnDuty: 6,
    rating: 4.9,
    aov: 96_543,
  },
  {
    rank: 2,
    badge: "#2 Top Profit",
    branch: "BarberX Kemang Village",
    shortName: "Kemang",
    status: "BUKA",
    revenue: 132_800_000,
    targetAchievement: 98.5,
    profitMargin: 38.2,
    transactions: 1376,
    barbersOnDuty: 5,
    rating: 4.8,
    aov: 96_512,
  },
  {
    rank: 3,
    badge: "#3 High Growth",
    branch: "BarberX Dago Heritage",
    shortName: "Dago",
    status: "BUKA",
    revenue: 118_200_000,
    targetAchievement: 102.0,
    profitMargin: 36.8,
    transactions: 1225,
    barbersOnDuty: 4,
    rating: 4.9,
    aov: 96_490,
  },
  {
    rank: 4,
    badge: "#4 Rising Star",
    branch: "BarberX Seminyak Sunset",
    shortName: "Seminyak",
    status: "BUKA",
    revenue: 75_500_000,
    targetAchievement: 92.4,
    profitMargin: 33.1,
    transactions: 783,
    barbersOnDuty: 3,
    rating: 4.7,
    aov: 96_424,
  },
];
export const BRANCH_REVENUES = BRANCH_LEADERBOARD_DETAILS.map((b) => ({
  branch: b.branch,
  shortName: b.shortName,
  revenue: b.revenue,
  transactions: b.transactions,
  aov: b.aov,
}));

/* ─── Category & Branch Distribution ───────────────────────────────── */

export const CATEGORY_CONTRIBUTION = [
  { name: "Haircut & Styling", value: 58, color: "#06b6d4" },
  { name: "Grooming & Spa", value: 24, color: "#8b5cf6" },
  { name: "Pomade & Retail", value: 18, color: "#f59e0b" },
];

export const BRANCH_CONTRIBUTION = [
  { name: "Sudirman", value: 156400000, percent: 32.4, color: "#06b6d4" },
  { name: "Kemang", value: 132800000, percent: 27.5, color: "#3b82f6" },
  { name: "Dago", value: 118200000, percent: 24.5, color: "#8b5cf6" },
  { name: "Seminyak", value: 75500000, percent: 15.6, color: "#f59e0b" },
];
