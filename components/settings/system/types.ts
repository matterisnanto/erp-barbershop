/* Shared types for System Settings tabs */

export interface BusinessProfile {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  npwp: string;
  website: string;
}

export interface PosTaxConfig {
  taxEnabled: boolean;
  taxRate: number;
  taxLabel: string;
  serviceChargeEnabled: boolean;
  serviceChargeRate: number;
}

export interface ReceiptConfig {
  headerLine1: string;
  headerLine2: string;
  footerLine1: string;
  footerLine2: string;
  footerLine3: string;
  paperWidth: "58" | "80";
  showLogo: boolean;
  showQr: boolean;
}

export interface PinSupervisorConfig {
  currentPin: string;
  newPin: string;
  confirmPin: string;
  sessionTimeout: number;
}

export interface PrinterConfig {
  printerName: string;
  printerIp: string;
  autoPrint: boolean;
  edcEnabled: boolean;
  edcPort: string;
}

export interface BackupSyncConfig {
  lastBackup: string;
  lastSync: string;
  autoSync: boolean;
  syncInterval: number;
}
