/**
 * Demo data for CRM, Membership, Loyalty, and Happy Hour Promos.
 */

import type {
  Customer,
  CustomerSummary,
  CRMKpi,
  HappyHourPromo,
  LoyaltyTransaction,
  MembershipPackage,
  MembershipSubscription,
  RedemptionCatalogItem,
} from "@/lib/crm/types";

// ── Customers ──────────────────────────────────────────────────────────────

export const DEMO_CUSTOMERS: Customer[] = [
  { id: "cust-001", name: "Andi Pratama", phone: "0812-3456-7890", email: "andi.pratama@gmail.com", gender: "MALE", dateOfBirth: "1990-03-15", tier: "PLATINUM", depositBalance: 350_000, loyaltyPoints: 5820, totalVisits: 72, totalSpent: 14_400_000, lastVisitDate: "2026-09-24", registeredBranchId: "br-001", registeredBranchName: "BarberX Sudirman", registeredAt: "2024-01-10", isActive: true, notes: "Pelanggan setia, suka fade cut" },
  { id: "cust-002", name: "Rizky Aditya", phone: "0813-9876-5432", email: "rizky.a@outlook.com", gender: "MALE", dateOfBirth: "1995-07-22", tier: "GOLD", depositBalance: 150_000, loyaltyPoints: 2450, totalVisits: 38, totalSpent: 7_600_000, lastVisitDate: "2026-09-20", registeredBranchId: "br-001", registeredBranchName: "BarberX Sudirman", registeredAt: "2024-06-01", isActive: true, notes: null },
  { id: "cust-003", name: "Dimas Surya", phone: "0821-1122-3344", email: null, gender: "MALE", dateOfBirth: "1988-11-08", tier: "GOLD", depositBalance: 200_000, loyaltyPoints: 2100, totalVisits: 32, totalSpent: 6_400_000, lastVisitDate: "2026-09-18", registeredBranchId: "br-002", registeredBranchName: "BarberX Kemang", registeredAt: "2024-03-15", isActive: true, notes: "Suka konsultasi styling" },
  { id: "cust-004", name: "Budi Hartono", phone: "0856-5566-7788", email: "budi.h@gmail.com", gender: "MALE", dateOfBirth: "1985-01-30", tier: "SILVER", depositBalance: 50_000, loyaltyPoints: 780, totalVisits: 15, totalSpent: 3_000_000, lastVisitDate: "2026-09-10", registeredBranchId: "br-002", registeredBranchName: "BarberX Kemang", registeredAt: "2025-01-20", isActive: true, notes: null },
  { id: "cust-005", name: "Fajar Nugroho", phone: "0878-9900-1122", email: null, gender: "MALE", dateOfBirth: "1992-05-17", tier: "SILVER", depositBalance: 100_000, loyaltyPoints: 620, totalVisits: 12, totalSpent: 2_400_000, lastVisitDate: "2026-09-15", registeredBranchId: "br-003", registeredBranchName: "BarberX BSD", registeredAt: "2025-03-10", isActive: true, notes: null },
  { id: "cust-006", name: "Reza Mahendra", phone: "0811-2233-4455", email: "reza.m@yahoo.com", gender: "MALE", dateOfBirth: "1998-09-12", tier: "BRONZE", depositBalance: 0, loyaltyPoints: 180, totalVisits: 5, totalSpent: 1_000_000, lastVisitDate: "2026-08-28", registeredBranchId: "br-001", registeredBranchName: "BarberX Sudirman", registeredAt: "2026-06-01", isActive: true, notes: null },
  { id: "cust-007", name: "Tono Sugiarto", phone: "0822-3344-5566", email: null, gender: "MALE", dateOfBirth: "1980-04-25", tier: "PLATINUM", depositBalance: 500_000, loyaltyPoints: 6200, totalVisits: 85, totalSpent: 17_000_000, lastVisitDate: "2026-09-25", registeredBranchId: "br-003", registeredBranchName: "BarberX BSD", registeredAt: "2023-09-01", isActive: true, notes: "VIP" },
  { id: "cust-008", name: "Ahmad Fauzi", phone: "0833-4455-6677", email: "ahmad.f@gmail.com", gender: "MALE", dateOfBirth: "1993-12-03", tier: "BRONZE", depositBalance: 0, loyaltyPoints: 80, totalVisits: 3, totalSpent: 600_000, lastVisitDate: "2026-09-05", registeredBranchId: "br-002", registeredBranchName: "BarberX Kemang", registeredAt: "2026-08-01", isActive: true, notes: null },
  { id: "cust-009", name: "Siti Rahayu", phone: "0855-6677-8899", email: "siti.r@gmail.com", gender: "FEMALE", dateOfBirth: "1991-08-19", tier: "GOLD", depositBalance: 120_000, loyaltyPoints: 2800, totalVisits: 28, totalSpent: 5_600_000, lastVisitDate: "2026-09-22", registeredBranchId: "br-001", registeredBranchName: "BarberX Sudirman", registeredAt: "2024-08-10", isActive: true, notes: "Suka hair coloring" },
  { id: "cust-010", name: "Hendra Wijaya", phone: "0866-7788-9900", email: null, gender: "MALE", dateOfBirth: "1987-02-14", tier: "SILVER", depositBalance: 80_000, loyaltyPoints: 550, totalVisits: 11, totalSpent: 2_200_000, lastVisitDate: "2026-09-12", registeredBranchId: "br-003", registeredBranchName: "BarberX BSD", registeredAt: "2025-06-20", isActive: true, notes: null },
];

// ── Loyalty Transactions ───────────────────────────────────────────────────

export const DEMO_LOYALTY_TRANSACTIONS: LoyaltyTransaction[] = [
  { id: "loy-001", customerId: "cust-001", points: 100, source: "MEMBERSHIP_BONUS", description: "Bonus pembelian paket VIP", createdAt: "2026-09-01", runningBalance: 5720 },
  { id: "loy-002", customerId: "cust-001", points: 15, source: "SPEND", description: "Pembelian Rp300.000", createdAt: "2026-09-24", runningBalance: 5820 },
  { id: "loy-003", customerId: "cust-002", points: 10, source: "VISIT", description: "Kunjungan #38", createdAt: "2026-09-20", runningBalance: 2450 },
  { id: "loy-004", customerId: "cust-003", points: 50, source: "REFERRAL", description: "Referral Ahmad Fauzi", createdAt: "2026-08-01", runningBalance: 2080 },
  { id: "loy-005", customerId: "cust-003", points: 10, source: "VISIT", description: "Kunjungan #32", createdAt: "2026-09-18", runningBalance: 2100 },
  { id: "loy-006", customerId: "cust-007", points: -200, source: "REDEMPTION", description: "Tukar poin diskon Rp20.000", createdAt: "2026-09-15", runningBalance: 6000 },
  { id: "loy-007", customerId: "cust-007", points: 15, source: "SPEND", description: "Pembelian Rp300.000", createdAt: "2026-09-25", runningBalance: 6200 },
  { id: "loy-008", customerId: "cust-009", points: 10, source: "VISIT", description: "Kunjungan #28", createdAt: "2026-09-22", runningBalance: 2800 },
];

// ── Membership Packages ────────────────────────────────────────────────────

export const DEMO_MEMBERSHIP_PACKAGES: MembershipPackage[] = [
  { id: "pkg-001", name: "Basic Cut", description: "2 sesi pangkas/bulan untuk pelanggan reguler.", price: 150_000, period: "MONTHLY", includedSessions: 2, retailDiscountPercent: 5, bonusPoints: 50, isActive: true },
  { id: "pkg-002", name: "Pro Cut", description: "4 sesi pangkas + 1 treatment/bulan.", price: 300_000, period: "MONTHLY", includedSessions: 4, retailDiscountPercent: 10, bonusPoints: 150, isActive: true },
  { id: "pkg-003", name: "VIP Cut", description: "Pangkas tak terbatas + diskon produk + prioritas.", price: 3_000_000, period: "YEARLY", includedSessions: 999, retailDiscountPercent: 20, bonusPoints: 1000, isActive: true },
  { id: "pkg-004", name: "Family Cut", description: "6 sesi pangkas untuk max 3 anggota keluarga.", price: 750_000, period: "QUARTERLY", includedSessions: 6, retailDiscountPercent: 15, bonusPoints: 300, isActive: true },
];

// ── Active Subscriptions ───────────────────────────────────────────────────

export const DEMO_SUBSCRIPTIONS: MembershipSubscription[] = [
  { id: "sub-001", customerId: "cust-001", customerName: "Andi Pratama", customerPhone: "0812-3456-7890", packageId: "pkg-003", packageName: "VIP Cut", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31", sessionsUsed: 18, sessionsRemaining: 981, autoRenew: true, branchId: "br-001", branchName: "BarberX Sudirman" },
  { id: "sub-002", customerId: "cust-002", customerName: "Rizky Aditya", customerPhone: "0813-9876-5432", packageId: "pkg-002", packageName: "Pro Cut", status: "ACTIVE", startDate: "2026-09-01", expiryDate: "2026-09-30", sessionsUsed: 2, sessionsRemaining: 2, autoRenew: true, branchId: "br-001", branchName: "BarberX Sudirman" },
  { id: "sub-003", customerId: "cust-003", customerName: "Dimas Surya", customerPhone: "0821-1122-3344", packageId: "pkg-002", packageName: "Pro Cut", status: "ACTIVE", startDate: "2026-09-01", expiryDate: "2026-09-30", sessionsUsed: 3, sessionsRemaining: 1, autoRenew: false, branchId: "br-002", branchName: "BarberX Kemang" },
  { id: "sub-004", customerId: "cust-009", customerName: "Siti Rahayu", customerPhone: "0855-6677-8899", packageId: "pkg-004", packageName: "Family Cut", status: "ACTIVE", startDate: "2026-07-01", expiryDate: "2026-09-30", sessionsUsed: 4, sessionsRemaining: 2, autoRenew: true, branchId: "br-001", branchName: "BarberX Sudirman" },
  { id: "sub-005", customerId: "cust-007", customerName: "Tono Sugiarto", customerPhone: "0822-3344-5566", packageId: "pkg-003", packageName: "VIP Cut", status: "ACTIVE", startDate: "2026-01-01", expiryDate: "2026-12-31", sessionsUsed: 24, sessionsRemaining: 975, autoRenew: true, branchId: "br-003", branchName: "BarberX BSD" },
  { id: "sub-006", customerId: "cust-004", customerName: "Budi Hartono", customerPhone: "0856-5566-7788", packageId: "pkg-001", packageName: "Basic Cut", status: "EXPIRED", startDate: "2026-07-01", expiryDate: "2026-07-31", sessionsUsed: 2, sessionsRemaining: 0, autoRenew: false, branchId: "br-002", branchName: "BarberX Kemang" },
];

// ── Happy Hour Promos ──────────────────────────────────────────────────────

export const DEMO_HAPPY_HOUR_PROMOS: HappyHourPromo[] = [
  { id: "promo-001", name: "Senin Hemat", description: "Diskon 15% semua layanan pangkas Senin sore", discountPercent: 15, startTime: "14:00", endTime: "17:00", days: ["MON"], applicableServices: [], isActive: true, branchId: null, usageCount: 127 },
  { id: "promo-002", name: "Early Bird", description: "Diskon 10% datang sebelum jam 10 pagi (Senin-Jumat)", discountPercent: 10, startTime: "08:00", endTime: "10:00", days: ["MON", "TUE", "WED", "THU", "FRI"], applicableServices: [], isActive: true, branchId: null, usageCount: 256 },
  { id: "promo-003", name: "Rabu Treatment", description: "Diskon 20% layanan treatment hari Rabu", discountPercent: 20, startTime: "10:00", endTime: "20:00", days: ["WED"], applicableServices: ["TREATMENT"], isActive: true, branchId: null, usageCount: 45 },
  { id: "promo-004", name: "BSD Night Cut", description: "Diskon eksklusif cabang BSD sesi malam", discountPercent: 12, startTime: "18:00", endTime: "21:00", days: ["THU", "FRI"], applicableServices: [], isActive: true, branchId: "br-003", usageCount: 89 },
];

// ── Customer Tier Summaries ────────────────────────────────────────────────

export const DEMO_CUSTOMER_SUMMARIES: CustomerSummary[] = [
  { tier: "PLATINUM", count: 2, avgSpend: 15_700_000, totalLoyaltyPoints: 12_020 },
  { tier: "GOLD", count: 3, avgSpend: 6_533_333, totalLoyaltyPoints: 7_350 },
  { tier: "SILVER", count: 3, avgSpend: 2_533_333, totalLoyaltyPoints: 1_950 },
  { tier: "BRONZE", count: 2, avgSpend: 800_000, totalLoyaltyPoints: 260 },
];

// ── Dashboard KPIs ─────────────────────────────────────────────────────────

export const DEMO_CRM_KPIS: CRMKpi[] = [
  { label: "Total Pelanggan Aktif", value: "84", delta: "+12", trend: "up", hint: "Aktif bulan ini" },
  { label: "Total Member Terdaftar", value: "42", delta: "+5", trend: "up", hint: "Tier Gold & Silver" },
  { label: "Akumulasi Poin Loyalitas", value: "28.450 Pts", delta: "+3.200", trend: "up", hint: "Poin tersimpan" },
  { label: "Tingkat Retensi Kunjungan", value: "78.5%", delta: "+4.2%", trend: "up", hint: "Repeat visit rate" },
];

// ── Redemption Catalog ───────────────────────────────────────────────────

export const DEMO_REDEMPTION_CATALOG: RedemptionCatalogItem[] = [
  { id: "red-001", name: "Voucher Diskon Rp 25.000", description: "Potongan langsung Rp 25.000 di kasir", pointsCost: 200, icon: "tag", isActive: true },
  { id: "red-002", name: "Voucher Diskon Rp 50.000", description: "Potongan langsung Rp 50.000 di kasir", pointsCost: 380, icon: "tag", isActive: true },
  { id: "red-003", name: "Free Wash & Hair Styling", description: "Cuci rambut + styling gratis satu kali", pointsCost: 350, icon: "sparkles", isActive: true },
  { id: "red-004", name: "Free Gentleman Haircut", description: "Potong rambut pria gratis satu kali", pointsCost: 500, icon: "scissors", isActive: true },
  { id: "red-005", name: "Free Complete Package", description: "Potong + cuci + treatment lengkap", pointsCost: 800, icon: "crown", isActive: true },
  { id: "red-006", name: "Pomade Exclusive BarberX", description: "Pomade eksklusus 100ml BarberX barbershop", pointsCost: 750, icon: "gift", isActive: true },
];

// ── Demo Service History ──────────────────────────────────────────────────

export interface ServiceHistoryEntry {
  id: string;
  customerId: string;
  date: string;
  service: string;
  barber: string;
  branchName: string;
  amount: number;
  rating: number;
}

export const DEMO_SERVICE_HISTORY: ServiceHistoryEntry[] = [
  { id: "svc-001", customerId: "cust-001", date: "2026-09-24", service: "Gentleman Haircut + Styling", barber: "Mas Rizal", branchName: "BarberX Sudirman", amount: 200_000, rating: 5 },
  { id: "svc-002", customerId: "cust-001", date: "2026-09-10", service: "Fade Cut + Hair Wash", barber: "Mas Rizal", branchName: "BarberX Sudirman", amount: 150_000, rating: 5 },
  { id: "svc-003", customerId: "cust-002", date: "2026-09-20", service: "Gentleman Haircut", barber: "Mas Andi", branchName: "BarberX Sudirman", amount: 100_000, rating: 4 },
  { id: "svc-004", customerId: "cust-003", date: "2026-09-18", service: "Hair Coloring + Treatment", barber: "Mas Dimas", branchName: "BarberX Kemang", amount: 350_000, rating: 5 },
  { id: "svc-005", customerId: "cust-009", date: "2026-09-22", service: "Hair Coloring Premium", barber: "Mas Andi", branchName: "BarberX Sudirman", amount: 400_000, rating: 5 },
];
