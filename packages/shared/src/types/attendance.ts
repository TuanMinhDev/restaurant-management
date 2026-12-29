import type { AttendanceRequestKind, HandoverStatus, ReviewStatus } from '../constants/workforce';
import type { Reference } from './api';
import type { MyShift } from './workforce';

export interface AttendanceTimes {
  checkInAt: string | null;
  checkOutAt: string | null;
  workedMinutes: number;
  lateMinutes: number;
  earlyMinutes: number;
  isAdjusted: boolean;
}

export interface TodayShift {
  shift: MyShift;
  attendance: AttendanceTimes | null;
  canCheckIn: boolean;
  canCheckOut: boolean;
  checkInOpensAt: string;
  isNetworkAllowed: boolean;
  hasPendingRequest: boolean;
}

export interface AttendanceEntry {
  assignmentId: number;
  employee: Reference;
  positionName: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  attendance: AttendanceTimes | null;
  isEnded: boolean;
}

export interface AttendanceSummary {
  working: Reference[];
  absent: Reference[];
  upcoming: Reference[];
  finished: Reference[];
  onLeave: Reference[];
}

export interface AttendanceRequest {
  id: number;
  employee: Reference;
  shift: MyShift;
  kind: AttendanceRequestKind;
  checkInAt: string | null;
  checkOutAt: string | null;
  ipAddress: string | null;
  reason: string;
  status: ReviewStatus;
  reviewNote: string | null;
  createdAt: string;
}

export interface AttendanceSettings {
  currentIp: string | null;
  networks: { id: number; address: string; label: string }[];
  earlyCheckInMinutes: number;
  lateGraceMinutes: number;
}

export interface TimesheetTotals {
  scheduledShifts: number;
  workedShifts: number;
  workedMinutes: number;
  lateCount: number;
  earlyCount: number;
  missingCount: number;
  leaveDays: number;
}

export interface TimesheetEntry extends TimesheetTotals {
  employee: Reference;
}

export interface Timesheet {
  isLocked: boolean;
  lockedAt: string | null;
  lockedBy: string | null;
  pendingRequests: number;
  entries: TimesheetEntry[];
}

export interface MyTimesheet {
  branches: { branch: Reference; isLocked: boolean; totals: TimesheetTotals }[];
  days: { shift: MyShift; attendance: AttendanceTimes | null; isEnded: boolean; isLocked: boolean }[];
}

export interface Handover {
  id: number;
  branch: Reference;
  fromUser: Reference;
  toUser: Reference;
  shiftName: string;
  openingCash: number;
  closingCash: number;
  openOrderCodes: string[];
  inventoryNote: string | null;
  equipmentNote: string | null;
  issueNote: string | null;
  status: HandoverStatus;
  responseNote: string | null;
  respondedAt: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}
