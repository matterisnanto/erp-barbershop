/**
 * Quality Control business rules: SOP checklist templates,
 * escalation severity mapping, and rating aggregation helpers.
 */

import type {
  BarberRatingSummary,
  ChecklistStatus,
  EscalationSeverity,
  SOPCategory,
  SOPChecklistItem,
  StarRating,
} from "@/lib/quality-control/types";

// ── SOP Category Metadata ──────────────────────────────────────────────────

export const SOP_CATEGORY_META: Record<SOPCategory, { label: string; icon: string; variant: string }> = {
  HYGIENE: { label: "Kebersihan Diri", icon: "Sparkles", variant: "success" },
  SANITASI_ALAT: { label: "Sanitasi Alat", icon: "Wrench", variant: "warning" },
  KEBERSIHAN_RUANGAN: { label: "Kebersihan Ruangan", icon: "Home", variant: "cyan" },
  PROTOKOL_K3: { label: "Protokol K3", icon: "Shield", variant: "danger" },
  PELAYANAN_PELANGGAN: { label: "Pelayanan Pelanggan", icon: "Users", variant: "glass" },
};

// ── Default SOP Checklist ──────────────────────────────────────────────────

export const DEFAULT_SOP_CHECKLIST: SOPChecklistItem[] = [
  // HYGIENE
  { id: "sop-01", category: "HYGIENE", label: "Cuci tangan sebelum melayani", description: "Barber mencuci tangan dengan sabun antibakteri sebelum memulai pangkas", isRequired: true },
  { id: "sop-02", category: "HYGIENE", label: "Pakai sarung tangan (opsional)", description: "Sarung tangan bersih digunakan untuk treatment tertentu", isRequired: false },
  { id: "sop-03", category: "HYGIENE", label: "Apron bersih & rapi", description: "Barber mengenakan apron yang bersih dan dalam kondisi baik", isRequired: true },

  // SANITASI ALAT
  { id: "sop-04", category: "SANITASI_ALAT", label: "Desinfeksi clipper sebelum dipakai", description: "Semprotkan desinfektan pada clipper sebelum digunakan pada pelanggan baru", isRequired: true },
  { id: "sop-05", category: "SANITASI_ALAT", label: "Desinfeksi sisir & aksesoris", description: "Rendam sisir, kuas, dan aksesoris lain dalam larutan desinfektan", isRequired: true },
  { id: "sop-06", category: "SANITASI_ALAT", label: "Ganti pisau cukur / shavette", description: "Gunakan pisau baru (disposable) untuk setiap pelanggan", isRequired: true },
  { id: "sop-07", category: "SANITASI_ALAT", label: "Sterilisasi UV (jika tersedia)", description: "Masukkan alat ke sterilizer UV selama minimal 10 menit", isRequired: false },

  // KEBERSIHAN RUANGAN
  { id: "sop-08", category: "KEBERSIHAN_RUANGAN", label: "Pel lantai sebelum buka", description: "Pel lantai dengan desinfektan sebelum jam operasional", isRequired: true },
  { id: "sop-09", category: "KEBERSIHAN_RUANGAN", label: "Bersihkan kaca & cermin", description: " lap kaca cermin dari debu dan sisa rambut", isRequired: true },
  { id: "sop-10", category: "KEBERSIHAN_RUANGAN", label: "Kosongkan tempat sampah", description: "Buang sampah dan ganti kantong plastik", isRequired: true },
  { id: "sop-11", category: "KEBERSIHAN_RUANGAN", label: "Cek ketersediaan handuk bersih", description: "Pastikan stok handuk bersih cukup untuk hari operasional", isRequired: true },

  // PROTOKOL K3
  { id: "sop-12", category: "PROTOKOL_K3", label: "APAR dalam kondisi siap", description: "Alat Pemadam Api Ringan (APAR) terisi dan mudah diakses", isRequired: true },
  { id: "sop-13", category: "PROTOKOL_K3", label: "Jalur evakuasi terbebas", description: "Tidak ada penghalang di jalur keluar darurat", isRequired: true },
  { id: "sop-14", category: "PROTOKOL_K3", label: "Kotak P3K tersedia", description: "Kotak P3K lengkap dan tidak kadaluarsa", isRequired: true },

  // PELAYANAN PELANGGAN
  { id: "sop-15", category: "PELAYANAN_PELANGGAN", label: "Sapa pelanggan dengan ramah", description: "Ucapkan salaman dan tawarkan menu layanan", isRequired: true },
  { id: "sop-16", category: "PELAYANAN_PELANGGAN", label: "Tawarkan minuman", description: "Sediakan air minum atau teh untuk pelanggan", isRequired: true },
  { id: "sop-17", category: "PELAYANAN_PELANGGAN", label: "Konfirmasi hasil akhir", description: "Tunjukkan hasil pangkas di cermin dan tanyakan kepuasan", isRequired: true },
];

// ── Escalation Severity ────────────────────────────────────────────────────

export const SEVERITY_META: Record<EscalationSeverity, { label: string; variant: string; color: string }> = {
  LOW: { label: "Rendah", variant: "glass", color: "text-slate-500" },
  MEDIUM: { label: "Sedang", variant: "warning", color: "text-amber-500" },
  HIGH: { label: "Tinggi", variant: "danger", color: "text-red-500" },
  CRITICAL: { label: "Kritis", variant: "danger", color: "text-red-600" },
};

// ── Rating Aggregation ─────────────────────────────────────────────────────

export function aggregateBarberRatings(reviews: { barberId: string; barberName: string; branchName: string; rating: StarRating; }[]): BarberRatingSummary[] {
  const map = new Map<string, BarberRatingSummary>();

  for (const r of reviews) {
    let summary = map.get(r.barberId);
    if (!summary) {
      summary = {
        barberId: r.barberId,
        barberName: r.barberName,
        branchName: r.branchName,
        totalReviews: 0,
        avgRating: 0,
        fiveStarCount: 0,
        lowRatingCount: 0,
        escalationCount: 0,
      };
      map.set(r.barberId, summary);
    }
    summary.totalReviews++;
    summary.avgRating += r.rating;
    if (r.rating === 5) summary.fiveStarCount++;
    if (r.rating < 3) {
      summary.lowRatingCount++;
      summary.escalationCount++;
    }
  }

  return Array.from(map.values()).map((s) => ({
    ...s,
    avgRating: Math.round((s.avgRating / s.totalReviews) * 10) / 10,
  }));
}

/** Calculate overall SOP inspection pass rate. */
export function inspectionPassRate(items: { status: ChecklistStatus }[]): number {
  const required = items.filter((i) => i.status !== "N/A");
  if (required.length === 0) return 100;
  const passed = required.filter((i) => i.status === "PASS").length;
  return Math.round((passed / required.length) * 100);
}
