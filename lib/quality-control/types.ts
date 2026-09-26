/**
 * Quality Control & SOP Inspection domain types.
 *
 * Post-service customer reviews, star ratings, automatic escalation
 * alerts for low ratings, and daily SOP hygiene/sanitation checklists.
 */

// ── Reviews & Ratings ──────────────────────────────────────────────────────

export type StarRating = 1 | 2 | 3 | 4 | 5;

export type ReviewStatus = "PUBLISHED" | "FLAGGED" | "RESOLVED" | "DISMISSED";

export type EscalationSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ServiceReview {
  id: string;
  customerId: string;
  customerName: string;
  barberId: string;
  barberName: string;
  branchId: string;
  branchName: string;
  serviceName: string;
  rating: StarRating;
  comment: string;
  /** Timestamp when the review was submitted. */
  submittedAt: string;
  status: ReviewStatus;
  /** Manager response to the review, if any. */
  managerResponse: string | null;
  managerResponseAt: string | null;
}

// ── Escalation Alerts ──────────────────────────────────────────────────────

export type EscalationStatus = "OPEN" | "ACKNOWLEDGED" | "IN_PROGRESS" | "RESOLVED";

export interface EscalationAlert {
  id: string;
  reviewId: string;
  customerId: string;
  customerName: string;
  barberId: string;
  barberName: string;
  branchId: string;
  branchName: string;
  branchManagerName: string;
  rating: StarRating;
  severity: EscalationSeverity;
  status: EscalationStatus;
  /** The customer's complaint that triggered escalation. */
  complaint: string;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  resolution: string | null;
}

// ── SOP Checklists ─────────────────────────────────────────────────────────

export type ChecklistStatus = "PASS" | "FAIL" | "N/A";

export type SOPCategory =
  | "HYGIENE"
  | "SANITASI_ALAT"
  | "KEBERSIHAN_RUANGAN"
  | "PROTOKOL_K3"
  | "PELAYANAN_PELANGGAN";

export interface SOPChecklistItem {
  id: string;
  category: SOPCategory;
  label: string;
  description: string;
  isRequired: boolean;
}

export interface SOPInspectionItem {
  checklistItemId: string;
  status: ChecklistStatus;
  notes: string;
}

export interface SOPInspection {
  id: string;
  branchId: string;
  branchName: string;
  inspectorId: string;
  inspectorName: string;
  inspectionDate: string;
  items: SOPInspectionItem[];
  overallStatus: "PASS" | "FAIL" | "PARTIAL";
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  notes: string;
}

// ── Reports ────────────────────────────────────────────────────────────────

export interface QCKpi {
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  hint: string;
}

export interface BarberRatingSummary {
  barberId: string;
  barberName: string;
  branchName: string;
  totalReviews: number;
  avgRating: number;
  fiveStarCount: number;
  lowRatingCount: number;
  escalationCount: number;
}
