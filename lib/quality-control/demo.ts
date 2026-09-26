/**
 * Demo data for Quality Control: reviews, escalations, and SOP inspections.
 */

import type {
  QCKpi,
  ServiceReview,
  SOPInspection,
} from "@/lib/quality-control/types";

// ── Reviews ────────────────────────────────────────────────────────────────

export const DEMO_REVIEWS: ServiceReview[] = [
  { id: "rev-001", customerId: "cust-001", customerName: "Andi Pratama", barberId: "bar-001", barberName: "Mas Rendi", branchId: "br-001", branchName: "BarberX Sudirman", serviceName: "Fade Cut Premium", rating: 5, comment: "Fade cut sangat presisi! Rendi selalu konsisten. Top!", submittedAt: "2026-09-24T15:30:00", status: "PUBLISHED", managerResponse: null, managerResponseAt: null },
  { id: "rev-002", customerId: "cust-002", customerName: "Rizky Aditya", barberId: "bar-001", barberName: "Mas Rendi", branchId: "br-001", branchName: "BarberX Sudirman", serviceName: "Classic Cut", rating: 4, comment: "Rapi dan cepat. Kursi sedikit goyang.", submittedAt: "2026-09-20T14:15:00", status: "PUBLISHED", managerResponse: "Terima kasih feedbacknya, kursi sudah diperbaiki.", managerResponseAt: "2026-09-21T09:00:00" },
  { id: "rev-003", customerId: "cust-003", customerName: "Dimas Surya", barberId: "bar-003", barberName: "Mas Andre", branchId: "br-002", branchName: "BarberX Kemang", serviceName: "Hair Spa Treatment", rating: 5, comment: "Hair spa mantap, rambut langsung halus.", submittedAt: "2026-09-18T16:45:00", status: "PUBLISHED", managerResponse: null, managerResponseAt: null },
  { id: "rev-004", customerId: "cust-004", customerName: "Budi Hartono", barberId: "bar-004", barberName: "Mas Doni", branchId: "br-002", branchName: "BarberX Kemang", serviceName: "Regular Cut", rating: 2, comment: "Hasil kurang rapi, sisi kiri tidak seimbang.", submittedAt: "2026-09-10T13:20:00", status: "FLAGGED", managerResponse: "Mohon maaf, kami sudah tegur barber terkait.", managerResponseAt: "2026-09-11T10:00:00" },
  { id: "rev-005", customerId: "cust-005", customerName: "Fajar Nugroho", barberId: "bar-005", barberName: "Mas Yoga", branchId: "br-003", branchName: "BarberX BSD", serviceName: "Fade Cut", rating: 4, comment: "Cukup bagus, perlu lebih sabar di blending.", submittedAt: "2026-09-15T15:00:00", status: "PUBLISHED", managerResponse: null, managerResponseAt: null },
  { id: "rev-006", customerId: "cust-007", customerName: "Tono Sugiarto", barberId: "bar-005", barberName: "Mas Yoga", branchId: "br-003", branchName: "BarberX BSD", serviceName: "Scalp Treatment", rating: 5, comment: "Excellent, Yoga sangat profesional.", submittedAt: "2026-09-25T11:30:00", status: "PUBLISHED", managerResponse: null, managerResponseAt: null },
  { id: "rev-007", customerId: "cust-009", customerName: "Siti Rahayu", barberId: "bar-001", barberName: "Mas Rendi", branchId: "br-001", branchName: "BarberX Sudirman", serviceName: "Hair Coloring", rating: 1, comment: "Warna hair coloring tidak sesuai permintaan, kecewa!", submittedAt: "2026-09-22T17:00:00", status: "FLAGGED", managerResponse: "Kami hubungi untuk perbaikan gratis.", managerResponseAt: "2026-09-23T08:30:00" },
  { id: "rev-008", customerId: "cust-008", customerName: "Ahmad Fauzi", barberId: "bar-003", barberName: "Mas Andre", branchId: "br-002", branchName: "BarberX Kemang", serviceName: "Regular Cut", rating: 3, comment: "Biasa saja, tidak ada yang istimewa tapi tidak jelek.", submittedAt: "2026-09-05T14:45:00", status: "PUBLISHED", managerResponse: null, managerResponseAt: null },
];

// ── Escalation Alerts ──────────────────────────────────────────────────────

export const DEMO_ESCALATIONS = [
  { id: "esc-001", reviewId: "rev-007", customerName: "Siti Rahayu", barberName: "Mas Rendi", branchName: "BarberX Sudirman", branchManagerName: "Pak Bambang", rating: 1 as const, severity: "CRITICAL" as const, status: "IN_PROGRESS" as const, complaint: "Warna hair coloring tidak sesuai permintaan.", createdAt: "2026-09-22T17:05:00", acknowledgedAt: "2026-09-23T08:00:00", resolvedAt: null, resolution: null },
  { id: "esc-002", reviewId: "rev-004", customerName: "Budi Hartono", barberName: "Mas Doni", branchName: "BarberX Kemang", branchManagerName: "Ibu Sari", rating: 2 as const, severity: "HIGH" as const, status: "ACKNOWLEDGED" as const, complaint: "Hasil pangkas tidak rapi, sisi kiri tidak seimbang.", createdAt: "2026-09-10T13:25:00", acknowledgedAt: "2026-09-10T15:00:00", resolvedAt: null, resolution: null },
];

// ── SOP Inspections ────────────────────────────────────────────────────────

const INSP_ITEMS_PASS = [
  "sop-01", "sop-03", "sop-04", "sop-05", "sop-06", "sop-08", "sop-09", "sop-10",
  "sop-11", "sop-12", "sop-13", "sop-14", "sop-15", "sop-16", "sop-17",
].map((id) => ({ checklistItemId: id, status: "PASS" as const, notes: "OK" }));

export const DEMO_SOP_INSPECTIONS: SOPInspection[] = [
  {
    id: "insp-001", branchId: "br-001", branchName: "BarberX Sudirman", inspectorId: "mgr-001", inspectorName: "Pak Bambang", inspectionDate: "2026-09-25",
    items: [
      ...INSP_ITEMS_PASS,
      { checklistItemId: "sop-02", status: "N/A" as const, notes: "Tidak perlu hari ini" },
      { checklistItemId: "sop-07", status: "FAIL" as const, notes: "UV sterilizer rusak" },
    ],
    overallStatus: "FAIL", totalChecks: 17, passedChecks: 15, failedChecks: 1, notes: "UV sterilizer perlu segera diperbaiki.",
  },
  {
    id: "insp-002", branchId: "br-002", branchName: "BarberX Kemang", inspectorId: "mgr-002", inspectorName: "Ibu Sari", inspectionDate: "2026-09-25",
    items: [
      ...INSP_ITEMS_PASS,
      { checklistItemId: "sop-02", status: "N/A" as const, notes: "-" },
      { checklistItemId: "sop-07", status: "PASS" as const, notes: "Berfungsi baik" },
    ],
    overallStatus: "PASS", totalChecks: 17, passedChecks: 17, failedChecks: 0, notes: "Semua standar terpenuhi.",
  },
];

// ── Dashboard KPIs ─────────────────────────────────────────────────────────

export const DEMO_QC_KPIS: QCKpi[] = [
  { label: "Rating Rata-rata", value: "3.6", delta: "+0.2", trend: "up", hint: "30 hari terakhir" },
  { label: "Total Ulasan", value: "8", delta: "+3", trend: "up", hint: "Bulan ini" },
  { label: "Escalation Aktif", value: "2", delta: "+1", trend: "down", hint: "Perlu tindakan" },
  { label: "SOP Pass Rate", value: "94%", delta: "+6%", trend: "up", hint: "Rata-rata cabang" },
];