/**
 * Asset management domain types.
 *
 * Tracks physical barbershop assets per branch with straight-line monthly
 * depreciation and a maintenance calendar.
 */

export type AssetCategory =
  | "FURNITURE"
  | "ELECTRONICS"
  | "TOOLS"
  | "VEHICLE"
  | "BUILDING"
  | "OTHER";

export type AssetCondition = "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DISPOSED";

export type MaintenanceType = "PREVENTIVE" | "CORRECTIVE" | "INSPECTION";

export type MaintenanceStatus = "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";

// ── Assets ───────────────────────────────────────────────────────────────────

export interface Asset {
  id: string;
  assetNumber: string;
  name: string;
  description: string | null;
  category: AssetCategory;
  branchId: string;
  branchName: string;
  purchaseDate: string;
  purchasePrice: number;
  salvageValue: number;
  usefulLifeMonths: number;
  /** Months elapsed since purchase. */
  ageMonths: number;
  /** purchasePrice - (accumulated depreciation). */
  currentValue: number;
  accumulatedDepreciation: number;
  /** Monthly straight-line depreciation = (purchasePrice - salvageValue) / usefulLifeMonths. */
  monthlyDepreciation: number;
  condition: AssetCondition;
  location: string | null;
  serialNumber: string | null;
  warrantyExpiry: string | null;
  lastMaintenanceDate: string | null;
  nextMaintenanceDate: string | null;
  isActive: boolean;
}

/** A line on the asset form before it is saved. */
export interface DraftAsset {
  name: string;
  description: string;
  category: AssetCategory;
  branchId: string;
  purchaseDate: string;
  purchasePrice: number;
  salvageValue: number;
  usefulLifeMonths: number;
  condition: AssetCondition;
  location: string;
  serialNumber: string;
  warrantyExpiry: string;
}

// ── Depreciation ─────────────────────────────────────────────────────────────

export interface DepreciationLine {
  month: string;
  /** Opening book value at the start of this month. */
  openingValue: number;
  /** The fixed amount deducted this month. */
  depreciation: number;
  /** Closing book value = opening - depreciation. */
  closingValue: number;
  /** Running total of accumulated depreciation. */
  accumulated: number;
}

export interface DepreciationSchedule {
  assetId: string;
  assetName: string;
  assetNumber: string;
  purchasePrice: number;
  salvageValue: number;
  usefulLifeMonths: number;
  monthlyDepreciation: number;
  lines: DepreciationLine[];
}

// ── Maintenance ──────────────────────────────────────────────────────────────

export interface MaintenanceRecord {
  id: string;
  assetId: string;
  assetName: string;
  assetNumber: string;
  branchName: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  scheduledDate: string;
  completedDate: string | null;
  description: string;
  cost: number;
  technician: string | null;
}

/** New maintenance to add to the calendar. */
export interface DraftMaintenance {
  assetId: string;
  type: MaintenanceType;
  scheduledDate: string;
  description: string;
  cost: number;
  technician: string;
}

// ── Asset Reports ────────────────────────────────────────────────────────────

export interface AssetSummaryKpi {
  label: string;
  value: string;
  hint: string;
}

export interface AssetCategorySummary {
  category: AssetCategory;
  count: number;
  totalPurchasePrice: number;
  totalCurrentValue: number;
  totalDepreciation: number;
}

/** Which month to generate depreciation entries for. */
export interface DepreciationRunInput {
  month: string; // "YYYY-MM"
  branchId: string;
}
