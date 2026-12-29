import type { AdjustmentKind, AllowanceKind, PayType, PayrollStatus } from '../constants/payroll';
import type { ReviewStatus } from '../constants/workforce';
import type { Reference } from './api';
import type { MyShift } from './workforce';

export interface OvertimeRequest {
  id: number;
  employee: Reference;
  shift: MyShift;
  minutes: number;
  reason: string;
  status: ReviewStatus;
  reviewNote: string | null;
  createdAt: string;
}

export interface SalaryAllowance {
  name: string;
  kind: AllowanceKind;
  amount: number;
}

export interface SalaryProfile {
  branch: Reference;
  effectiveFrom: string;
  payType: PayType;
  baseRate: number;
  standardShifts: number;
  overtimePercent: number;
  allowances: SalaryAllowance[];
  createdBy: string;
}

export interface EmployeeSalary {
  employee: Reference;
  positions: string[];
  canEdit: boolean;
  profiles: SalaryProfile[];
}

export interface PayrollAdjustment {
  id: number;
  employee: Reference;
  branch: Reference;
  month: string;
  kind: AdjustmentKind;
  amount: number;
  reason: string;
  status: ReviewStatus;
  createdBy: Reference;
  reviewNote: string | null;
  createdAt: string;
}

export interface PayslipLine {
  label: string;
  amount: number;
}

export interface Payslip {
  id: number;
  employee: Reference;
  branch: Reference;
  month: string;
  payType: PayType | null;
  baseRate: number;
  workedShifts: number;
  workedMinutes: number;
  paidLeaveDays: number;
  overtimeMinutes: number;
  basePay: number;
  overtimePay: number;
  allowancePay: number;
  kpiBonus: number;
  additions: number;
  deductions: number;
  netPay: number;
  lines: PayslipLine[];
  paidAt: string | null;
  acknowledgedAt: string | null;
}

export interface Payroll {
  id: number;
  status: PayrollStatus;
  total: number;
  note: string | null;
  createdBy: Reference;
  approvedBy: string | null;
  calculatedAt: string;
  approvedAt: string | null;
  paidAt: string | null;
  payslips: Payslip[];
}

export interface PayrollPeriod {
  isTimesheetLocked: boolean;
  pendingAdjustments: number;
  payroll: Payroll | null;
}
