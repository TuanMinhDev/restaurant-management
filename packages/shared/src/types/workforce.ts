import type {
  EmploymentStatus,
  EmploymentType,
  LeaveType,
  RegistrationStatus,
  ReviewStatus,
  ScheduleStatus,
  SwapStatus,
} from '../constants/workforce';
import type { Reference } from './api';

export interface Position extends Reference {
  isActive: boolean;
}

export interface EmployeeSummary {
  id: number;
  fullName: string;
  phone: string;
  branches: Reference[];
  positions: Reference[];
  employmentType: EmploymentType;
  status: EmploymentStatus;
  hiredOn: string | null;
  contractEndsOn: string | null;
  emergencyContact: string | null;
  note: string | null;
}

export interface StaffRequirement {
  positionId: number;
  positionName: string;
  quantity: number;
}

export interface ShiftTemplate {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  requirements: StaffRequirement[];
}

export interface ShiftInfo {
  id: number;
  date: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
}

export interface BoardAssignment {
  id: number;
  userId: number;
  fullName: string;
  positionId: number;
  positionName: string;
  isAcknowledged: boolean;
}

export interface BoardRegistration {
  userId: number;
  fullName: string;
  status: RegistrationStatus;
  note: string | null;
}

export interface BoardShift extends ShiftInfo {
  requirements: StaffRequirement[];
  assignments: BoardAssignment[];
  registrations: BoardRegistration[];
}

export interface BoardEmployee {
  id: number;
  fullName: string;
  positionIds: number[];
  weeklyMinutes: number;
  unavailableDates: string[];
  leaveDates: string[];
}

export interface ScheduleInfo {
  id: number;
  weekStart: string;
  status: ScheduleStatus;
  registrationDeadline: string;
}

export interface ScheduleBoard {
  schedule: ScheduleInfo | null;
  shifts: BoardShift[];
  employees: BoardEmployee[];
}

export interface AutoAssignResult {
  assigned: number;
  missing: number;
}

export interface MyShift extends ShiftInfo {
  assignmentId: number;
  branch: Reference;
  positionName: string;
  isAcknowledged: boolean;
}

export interface OpenShift extends ShiftInfo {
  branch: Reference;
  requirements: StaffRequirement[];
  registrationCount: number;
  registrationDeadline: string;
  isRegistrationOpen: boolean;
  myRegistration: { status: RegistrationStatus; note: string | null } | null;
}

export interface MyWeek {
  shifts: MyShift[];
  openShifts: OpenShift[];
  unavailableDates: string[];
}

export interface SwapCandidate extends Reference {
  shifts: MyShift[];
}

export interface ShiftSwap {
  id: number;
  requester: Reference;
  coworker: Reference;
  source: MyShift;
  target: MyShift | null;
  reason: string;
  status: SwapStatus;
  reviewNote: string | null;
  createdAt: string;
}

export interface LeaveRequest {
  id: number;
  employee: Reference;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: ReviewStatus;
  reviewNote: string | null;
  affectedShifts: number;
  createdAt: string;
}
