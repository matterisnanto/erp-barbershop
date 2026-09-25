/** HRM domain types shared by the attendance screen and the barber portal. */

export type AttendanceKind = "CLOCK_IN" | "CLOCK_OUT";

export type AttendanceStatus = "PRESENT" | "OUT_OF_RANGE" | "LEAVE" | "ABSENT";

/**
 * One clock event waiting to be written to Supabase. A shift is two events;
 * the attendance row pairs them by `serverAttendanceId`.
 */
export interface LocalAttendanceEvent {
  offlineGuid: string;
  userId: string;
  userName: string;
  branchId: string;
  kind: AttendanceKind;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  distanceMeters: number;
  isWithinRadius: boolean;
  status: AttendanceStatus;
  note: string | null;
  /** Data URL kept locally; the uploaded copy is referenced by selfiePath. */
  selfieDataUrl: string | null;
  selfiePath: string | null;
  /** Server row id, set once the clock-in has been uploaded. */
  serverAttendanceId: string | null;
  capturedAt: string;
  synced: 0 | 1;
  syncAttempts: number;
  syncError: string | null;
  createdAt: string;
}

export interface AttendanceShift {
  clockIn: LocalAttendanceEvent | null;
  clockOut: LocalAttendanceEvent | null;
  isOpen: boolean;
  /** Latest event of the day, used for the status pill. */
  latest: LocalAttendanceEvent | null;
}

export interface TeamAttendanceRow {
  id: string;
  userId: string;
  userName: string;
  clockIn: string;
  clockOut: string | null;
  status: string;
  isWithinRadius: boolean;
  distanceMeters: number | null;
  selfieUrl: string | null;
}

export type LeaveRequestType = "LEAVE" | "SHIFT_SWAP";
export type LeaveRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface LocalLeaveRequest {
  offlineGuid: string;
  userId: string;
  branchId: string;
  requestType: LeaveRequestType;
  startDate: string;
  endDate: string;
  reason: string;
  swapWithUserId: string | null;
  swapWithName: string | null;
  status: LeaveRequestStatus;
  synced: 0 | 1;
  syncAttempts: number;
  syncError: string | null;
  createdAt: string;
}

export interface LocalHaircutNote {
  offlineGuid: string;
  barberId: string;
  barberName: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  notes: string;
  photoDataUrl: string | null;
  photoPath: string | null;
  synced: 0 | 1;
  syncAttempts: number;
  syncError: string | null;
  createdAt: string;
}

export interface CommissionTier {
  id: string;
  name: string;
  minRevenue: number;
  maxRevenue: number | null;
  commissionPercentage: number;
  bonusAmount: number;
}

export interface BarberMonthlySummary {
  revenue: number;
  commission: number;
  transactions: number;
  services: number;
  averageRating: number | null;
  /** Revenue per day for the current month, oldest first. */
  dailySeries: { date: string; revenue: number }[];
}

export interface ClockCapturePayload {
  kind: AttendanceKind;
  reading: {
    latitude: number;
    longitude: number;
    accuracyMeters: number;
    capturedAt: string;
  };
  distanceMeters: number;
  isWithinRadius: boolean;
  selfieDataUrl: string;
  note: string | null;
  /** Set when the staff member knowingly clocks in outside the fence. */
  outOfRangeOverride: boolean;
}
