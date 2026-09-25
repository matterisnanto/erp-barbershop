import type { AssetCategory, AssetCondition, MaintenanceType, MaintenanceStatus } from "@/lib/assets/types";

export const ASSET_CATEGORY_META: Record<AssetCategory, { label: string; icon: string }> = {
  FURNITURE: { label: "Furniture", icon: "Armchair" },
  ELECTRONICS: { label: "Elektronik", icon: "Monitor" },
  TOOLS: { label: "Peralatan", icon: "Wrench" },
  VEHICLE: { label: "Kendaraan", icon: "Car" },
  BUILDING: { label: "Bangunan", icon: "Building2" },
  OTHER: { label: "Lainnya", icon: "Package" },
};

export const ASSET_CONDITION_META: Record<AssetCondition, { label: string; variant: string }> = {
  EXCELLENT: { label: "Sangat Baik", variant: "success" },
  GOOD: { label: "Baik", variant: "cyan" },
  FAIR: { label: "Cukup", variant: "warning" },
  POOR: { label: "Buruk", variant: "danger" },
  DISPOSED: { label: "Dibuang", variant: "glass" },
};

export const MAINTENANCE_TYPE_META: Record<MaintenanceType, { label: string; variant: string }> = {
  PREVENTIVE: { label: "Preventif", variant: "cyan" },
  CORRECTIVE: { label: "Korektif", variant: "warning" },
  INSPECTION: { label: "Inspeksi", variant: "success" },
};

export const MAINTENANCE_STATUS_META: Record<MaintenanceStatus, { label: string; variant: string }> = {
  SCHEDULED: { label: "Terjadwal", variant: "glass" },
  IN_PROGRESS: { label: "Dikerjakan", variant: "cyan" },
  COMPLETED: { label: "Selesai", variant: "success" },
  OVERDUE: { label: "Terlambat", variant: "danger" },
};

/** Straight-line monthly depreciation: (purchasePrice - salvageValue) / usefulLifeMonths. */
export function calcMonthlyDepreciation(purchasePrice: number, salvageValue: number, usefulLifeMonths: number): number {
  if (usefulLifeMonths <= 0) return 0;
  return Math.round((purchasePrice - salvageValue) / usefulLifeMonths);
}

/** Months elapsed since purchase date. */
export function calcAgeMonths(purchaseDate: string): number {
  const purchase = new Date(purchaseDate);
  const now = new Date();
  return (now.getFullYear() - purchase.getFullYear()) * 12 + (now.getMonth() - purchase.getMonth());
}

/** Current book value = purchasePrice - accumulatedDepreciation. */
export function calcCurrentValue(purchasePrice: number, accumulatedDepreciation: number): number {
  return Math.max(purchasePrice - accumulatedDepreciation, 0);
}

/** Total accumulated depreciation up to N months. */
export function calcAccumulatedDepreciation(monthlyDepreciation: number, ageMonths: number): number {
  return monthlyDepreciation * ageMonths;
}

/** Which maintenance records are overdue? */
export function isOverdue(scheduledDate: string): boolean {
  return new Date(scheduledDate) < new Date();
}

/** Days until next maintenance. */
export function daysUntilMaintenance(nextDate: string | null): number | null {
  if (!nextDate) return null;
  const diff = new Date(nextDate).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
