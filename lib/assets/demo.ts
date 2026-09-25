import type { Asset, AssetCategorySummary, DepreciationLine, DepreciationSchedule, MaintenanceRecord } from "@/lib/assets/types";

export const DEMO_ASSETS: Asset[] = [
  { id: "ast-001", assetNumber: "AST-SDM-0001", name: "Kursi Pangkas Hydraulic", description: "Kursi pangkas premium hydraulic hitam", category: "FURNITURE", branchId: "br-sudirman", branchName: "BarberX Flagship Sudirman", purchaseDate: "2024-01-15", purchasePrice: 4500000, salvageValue: 500000, usefulLifeMonths: 60, ageMonths: 20, currentValue: 3166667, accumulatedDepreciation: 1333333, monthlyDepreciation: 66667, condition: "GOOD", location: "Station 1", serialNumber: "CH-HYD-001", warrantyExpiry: "2027-01-15", lastMaintenanceDate: "2026-08-01", nextMaintenanceDate: "2026-11-01", isActive: true },
  { id: "ast-002", assetNumber: "AST-SDM-0002", name: "Kursi Pangkas Hydraulic", description: "Kursi pangkas premium hydraulic coklat", category: "FURNITURE", branchId: "br-sudirman", branchName: "BarberX Flagship Sudirman", purchaseDate: "2024-01-15", purchasePrice: 4500000, salvageValue: 500000, usefulLifeMonths: 60, ageMonths: 20, currentValue: 3166667, accumulatedDepreciation: 1333333, monthlyDepreciation: 66667, condition: "EXCELLENT", location: "Station 2", serialNumber: "CH-HYD-002", warrantyExpiry: "2027-01-15", lastMaintenanceDate: "2026-09-01", nextMaintenanceDate: "2026-12-01", isActive: true },
  { id: "ast-003", assetNumber: "AST-SDM-0003", name: "Wahl Legend Clipper", description: "Cordless clipper profesional", category: "TOOLS", branchId: "br-sudirman", branchName: "BarberX Flagship Sudirman", purchaseDate: "2025-03-10", purchasePrice: 1850000, salvageValue: 200000, usefulLifeMonths: 36, ageMonths: 18, currentValue: 1024306, accumulatedDepreciation: 825694, monthlyDepreciation: 45833, condition: "GOOD", location: "Station 1", serialNumber: "WL-LGD-001", warrantyExpiry: "2026-03-10", lastMaintenanceDate: "2026-09-15", nextMaintenanceDate: "2026-12-15", isActive: true },
  { id: "ast-004", assetNumber: "AST-SDM-0004", name: "Andis Fade Master Clipper", description: "Clipper fade presisi", category: "TOOLS", branchId: "br-sudirman", branchName: "BarberX Flagship Sudirman", purchaseDate: "2025-06-01", purchasePrice: 2200000, salvageValue: 200000, usefulLifeMonths: 36, ageMonths: 15, currentValue: 1388889, accumulatedDepreciation: 811111, monthlyDepreciation: 55556, condition: "EXCELLENT", location: "Station 3", serialNumber: "AN-FM-001", warrantyExpiry: "2027-06-01", lastMaintenanceDate: "2026-09-10", nextMaintenanceDate: "2026-12-10", isActive: true },
  { id: "ast-005", assetNumber: "AST-SDM-0005", name: "AC Daikin 1.5 PK", description: "Air conditioner split wall", category: "ELECTRONICS", branchId: "br-sudirman", branchName: "BarberX Flagship Sudirman", purchaseDate: "2023-06-20", purchasePrice: 6500000, salvageValue: 500000, usefulLifeMonths: 84, ageMonths: 27, currentValue: 4357143, accumulatedDepreciation: 2142857, monthlyDepreciation: 71429, condition: "GOOD", location: "Main hall", serialNumber: "DK-15PK-001", warrantyExpiry: "2028-06-20", lastMaintenanceDate: "2026-07-15", nextMaintenanceDate: "2026-10-15", isActive: true },
  { id: "ast-006", assetNumber: "AST-KMG-0001", name: "Kursi Pangkas Manual", description: "Kursi pangkas standar manual", category: "FURNITURE", branchId: "br-kemang", branchName: "BarberX Kemang Village", purchaseDate: "2024-06-01", purchasePrice: 2800000, salvageValue: 300000, usefulLifeMonths: 60, ageMonths: 15, currentValue: 2125000, accumulatedDepreciation: 675000, monthlyDepreciation: 41667, condition: "FAIR", location: "Station 1", serialNumber: null, warrantyExpiry: null, lastMaintenanceDate: "2026-06-01", nextMaintenanceDate: "2026-09-01", isActive: true },
  { id: "ast-007", assetNumber: "AST-DGO-0001", name: "Mirror Backbar 120cm", description: "Cermin barbershop LED", category: "FURNITURE", branchId: "br-dago", branchName: "BarberX Dago Heritage", purchaseDate: "2025-01-10", purchasePrice: 3500000, salvageValue: 300000, usefulLifeMonths: 72, ageMonths: 20, currentValue: 2611111, accumulatedDepreciation: 888889, monthlyDepreciation: 44444, condition: "EXCELLENT", location: "Main hall", serialNumber: "MB-LED-001", warrantyExpiry: "2028-01-10", lastMaintenanceDate: "2026-08-20", nextMaintenanceDate: "2027-02-20", isActive: true },
  { id: "ast-008", assetNumber: "AST-SDM-0008", name: "Hair Steamer Nobby", description: "Steamer rambut profesional", category: "ELECTRONICS", branchId: "br-sudirman", branchName: "BarberX Flagship Sudirman", purchaseDate: "2025-09-01", purchasePrice: 5200000, salvageValue: 500000, usefulLifeMonths: 60, ageMonths: 12, currentValue: 4310000, accumulatedDepreciation: 890000, monthlyDepreciation: 78333, condition: "GOOD", location: "Treatment area", serialNumber: "NB-HS-001", warrantyExpiry: "2027-09-01", lastMaintenanceDate: "2026-08-01", nextMaintenanceDate: "2026-11-01", isActive: true },
];

export const DEMO_CATEGORY_SUMMARIES: AssetCategorySummary[] = [
  { category: "FURNITURE", count: 4, totalPurchasePrice: 15300000, totalCurrentValue: 10077778, totalDepreciation: 5222222 },
  { category: "ELECTRONICS", count: 2, totalPurchasePrice: 11700000, totalCurrentValue: 8667143, totalDepreciation: 3032857 },
  { category: "TOOLS", count: 2, totalPurchasePrice: 4050000, totalCurrentValue: 2413195, totalDepreciation: 1636805 },
];

export const DEMO_MAINTENANCE: MaintenanceRecord[] = [
  { id: "mtc-001", assetId: "ast-001", assetName: "Kursi Pangkas Hydraulic", assetNumber: "AST-SDM-0001", branchName: "Sudirman", type: "PREVENTIVE", status: "COMPLETED", scheduledDate: "2026-08-01", completedDate: "2026-08-01", description: "Service hydraulic pump & pelumas", cost: 350000, technician: "Pak Budi" },
  { id: "mtc-002", assetId: "ast-003", assetName: "Wahl Legend Clipper", assetNumber: "AST-SDM-0003", branchName: "Sudirman", type: "PREVENTIVE", status: "COMPLETED", scheduledDate: "2026-09-15", completedDate: "2026-09-15", description: "Ganti blade & olesi minyak mesin", cost: 150000, technician: "Pak Budi" },
  { id: "mtc-003", assetId: "ast-006", assetName: "Kursi Pangkas Manual", assetNumber: "AST-KMG-0001", branchName: "Kemang", type: "CORRECTIVE", status: "OVERDUE", scheduledDate: "2026-09-01", completedDate: null, description: "Perbaikan hydraulic bocor", cost: 500000, technician: null },
  { id: "mtc-004", assetId: "ast-005", assetName: "AC Daikin 1.5 PK", assetNumber: "AST-SDM-0005", branchName: "Sudirman", type: "INSPECTION", status: "SCHEDULED", scheduledDate: "2026-10-15", completedDate: null, description: "Cek & bersihkan filter AC", cost: 200000, technician: "PT Sejuk AC" },
  { id: "mtc-005", assetId: "ast-002", assetName: "Kursi Pangkas Hydraulic", assetNumber: "AST-SDM-0002", branchName: "Sudirman", type: "PREVENTIVE", status: "SCHEDULED", scheduledDate: "2026-12-01", completedDate: null, description: "Service hydraulic pump berkala", cost: 350000, technician: "Pak Budi" },
  { id: "mtc-006", assetId: "ast-008", assetName: "Hair Steamer Nobby", assetNumber: "AST-SDM-0008", branchName: "Sudirman", type: "PREVENTIVE", status: "SCHEDULED", scheduledDate: "2026-11-01", completedDate: null, description: "Bersihkan tangki & kalibrasi", cost: 250000, technician: null },
];

export function generateDepreciationSchedule(asset: Asset): DepreciationSchedule {
  const monthlyDepr = asset.monthlyDepreciation;
  const lines: DepreciationLine[] = [];
  let openingValue = asset.purchasePrice;
  const purchaseDate = new Date(asset.purchaseDate);
  for (let i = 0; i < asset.usefulLifeMonths; i++) {
    const monthDate = new Date(purchaseDate);
    monthDate.setMonth(monthDate.getMonth() + i);
    const monthStr = monthDate.toISOString().slice(0, 7);
    const closingValue = Math.max(openingValue - monthlyDepr, asset.salvageValue);
    lines.push({ month: monthStr, openingValue, depreciation: monthlyDepr, closingValue, accumulated: asset.purchasePrice - closingValue });
    openingValue = closingValue;
  }
  return { assetId: asset.id, assetName: asset.name, assetNumber: asset.assetNumber, purchasePrice: asset.purchasePrice, salvageValue: asset.salvageValue, usefulLifeMonths: asset.usefulLifeMonths, monthlyDepreciation: monthlyDepr, lines };
}
