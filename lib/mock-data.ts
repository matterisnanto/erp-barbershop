/**
 * Seed data for Phase 1 (UI foundation).
 * Phase 2 replaces these mocks with Supabase queries scoped by `branch_id`.
 */

export type ServiceCategory =
  | "HAIRCUT"
  | "TREATMENT"
  | "COLORING"
  | "SHAVING"
  | "RETAIL";

export interface Branch {
  id: string;
  code?: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  managerName?: string;
  stationsCount?: number;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  openHours: string;
  rating: number;
  isOpen: boolean;
  isMaintenance?: boolean;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  category: ServiceCategory;
  popular?: boolean;
}

export interface Barber {
  id: string;
  name: string;
  branchId: string;
  specialty: string;
  rating: number;
  commissionTier: string;
  isActiveToday: boolean;
}

import type { UserRole } from "@/lib/auth/rbac";

/** Mirrors `WorkspaceUser` so the shell can swap fixtures for a real session. */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  branchId: string | null;
  initials: string;
}

export const branches: Branch[] = [
  {
    id: "br-sudirman",
    code: "CBG-JKT01",
    name: "BarberX Flagship Sudirman",
    city: "Jakarta Selatan",
    address: "Jl. Jend. Sudirman Kav. 52-53, SCBD, Jakarta Selatan",
    phone: "+62 21 5150 8801",
    managerName: "Hendra Wijaya",
    stationsCount: 8,
    latitude: -6.2297,
    longitude: 106.8083,
    radiusMeters: 75,
    openHours: "09.00 – 21.00 WIB",
    rating: 4.9,
    isOpen: true,
  },
  {
    id: "br-kemang",
    code: "CBG-JKT02",
    name: "BarberX Kemang Village",
    city: "Jakarta Selatan",
    address: "Kemang Village Mall Lt. 2, Jl. Pangeran Antasari No. 36, Jakarta",
    phone: "+62 21 5150 8802",
    managerName: "Dimas Saputra",
    stationsCount: 6,
    latitude: -6.2607,
    longitude: 106.8135,
    radiusMeters: 60,
    openHours: "10.00 – 22.00 WIB",
    rating: 4.8,
    isOpen: true,
  },
  {
    id: "br-dago",
    code: "CBG-BDG01",
    name: "BarberX Dago Heritage",
    city: "Bandung",
    address: "Jl. Ir. H. Juanda No. 128, Dago, Bandung",
    phone: "+62 22 2504 7712",
    managerName: "Bayu Anggara",
    stationsCount: 5,
    latitude: -6.885,
    longitude: 107.613,
    radiusMeters: 50,
    openHours: "09.00 – 20.00 WIB",
    rating: 4.7,
    isOpen: true,
  },
  {
    id: "br-seminyak",
    code: "CBG-DPS01",
    name: "BarberX Seminyak Sunset",
    city: "Bali",
    address: "Jl. Kayu Aya No. 21, Seminyak, Badung, Bali",
    phone: "+62 361 934 2201",
    managerName: "I Made Agus",
    stationsCount: 4,
    latitude: -8.6905,
    longitude: 115.159,
    radiusMeters: 80,
    openHours: "10.00 – 22.00 WITA",
    rating: 4.9,
    isOpen: false,
  },
];

export const serviceCategories: { id: ServiceCategory; label: string }[] = [
  { id: "HAIRCUT", label: "Pangkas Rambut" },
  { id: "TREATMENT", label: "Perawatan" },
  { id: "COLORING", label: "Pewarnaan" },
  { id: "SHAVING", label: "Cukur & Jenggot" },
  { id: "RETAIL", label: "Produk Retail" },
];

export const services: Service[] = [
  {
    id: "svc-regular",
    name: "Pangkas Reguler",
    description: "Potong rambut signature BarberX, cuci cepat, dan styling dasar.",
    price: 45000,
    durationMinutes: 30,
    category: "HAIRCUT",
    popular: true,
  },
  {
    id: "svc-premium",
    name: "Premium Cut & Wash",
    description: "Konsultasi gaya, pangkas presisi, hair wash, dan hair tonic.",
    price: 85000,
    durationMinutes: 50,
    category: "HAIRCUT",
    popular: true,
  },
  {
    id: "svc-kids",
    name: "Kids Haircut",
    description: "Pangkas rambut anak dengan kursi khusus dan barber sabar.",
    price: 50000,
    durationMinutes: 30,
    category: "HAIRCUT",
  },
  {
    id: "svc-shaving",
    name: "Royal Shaving & Beard Trim",
    description: "Cukur hangat dengan handuk panas, presisi garis jenggot.",
    price: 40000,
    durationMinutes: 25,
    category: "SHAVING",
  },
  {
    id: "svc-keratin",
    name: "Keratin Hair Treatment",
    description: "Perawatan keratin untuk rambut halus, berkilau, dan mudah diatur.",
    price: 200000,
    durationMinutes: 75,
    category: "TREATMENT",
  },
  {
    id: "svc-scalp",
    name: "Scalp Detox & Massage",
    description: "Detoks kulit kepala dengan massage 15 menit dan hair tonic.",
    price: 120000,
    durationMinutes: 45,
    category: "TREATMENT",
  },
  {
    id: "svc-color",
    name: "Hair Coloring",
    description: "Pewarnaan rambut profesional, termasuk after-color treatment.",
    price: 150000,
    durationMinutes: 90,
    category: "COLORING",
  },
  {
    id: "svc-pomade",
    name: "Pomade Matte 80gr",
    description: "Produk retail pomade matte hold kuat, aroma sandalwood.",
    price: 75000,
    durationMinutes: 0,
    category: "RETAIL",
  },
];

export const barbers: Barber[] = [
  {
    id: "bar-rizky",
    name: "Rizky Pratama",
    branchId: "br-sudirman",
    specialty: "Fade & Pompadour",
    rating: 4.9,
    commissionTier: "Tier 3 — 15%",
    isActiveToday: true,
  },
  {
    id: "bar-fajar",
    name: "Fajar Nugroho",
    branchId: "br-sudirman",
    specialty: "Classic Scissor Cut",
    rating: 4.8,
    commissionTier: "Tier 2 — 12%",
    isActiveToday: true,
  },
  {
    id: "bar-dimas",
    name: "Dimas Saputra",
    branchId: "br-kemang",
    specialty: "Textured Crop",
    rating: 4.7,
    commissionTier: "Tier 2 — 12%",
    isActiveToday: true,
  },
  {
    id: "bar-bayu",
    name: "Bayu Anggara",
    branchId: "br-dago",
    specialty: "Korean Two-Block",
    rating: 4.9,
    commissionTier: "Tier 3 — 15%",
    isActiveToday: false,
  },
  {
    id: "bar-agus",
    name: "Agus Setiawan",
    branchId: "br-seminyak",
    specialty: "Beard Sculpting",
    rating: 4.8,
    commissionTier: "Tier 3 — 15%",
    isActiveToday: true,
  },
];

export const currentUser: CurrentUser = {
  id: "demo-super-admin",
  name: "Andi Wijaya",
  email: "andi.wijaya@barberx.id",
  role: "SUPER_ADMIN",
  roleLabel: "Super Admin / Owner",
  branchId: null,
  initials: "AW",
};

export interface ExecutiveKpi {
  id: string;
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  hint: string;
}

export const executiveKpis: ExecutiveKpi[] = [
  {
    id: "revenue",
    label: "Revenue Konsolidasi",
    value: "Rp 482.900.000",
    delta: "+12,4%",
    trend: "up",
    hint: "Bulan berjalan · 4 cabang aktif",
  },
  {
    id: "gross-margin",
    label: "Gross Margin",
    value: "68,2%",
    delta: "+1,8%",
    trend: "up",
    hint: "HPP produk retail & consumable",
  },
  {
    id: "aov",
    label: "Average Order Value",
    value: "Rp 96.500",
    delta: "+5,1%",
    trend: "up",
    hint: "Per transaksi sukses",
  },
  {
    id: "transactions",
    label: "Total Transaksi",
    value: "5.004",
    delta: "-0,9%",
    trend: "down",
    hint: "Termasuk penjualan retail",
  },
];

/** Hourly queue distribution used by the peak-hours heatmap placeholder. */
export const peakHours: { hour: string; load: number }[] = [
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
];

export const bookingTimeSlots: string[] = [
  "09:00",
  "10:00",
  "11:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "19:00",
  "20:00",
];
