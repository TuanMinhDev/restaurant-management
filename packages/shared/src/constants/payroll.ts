export const PAY_TYPES = ['HOURLY', 'SHIFT', 'MONTHLY'] as const;
export const ALLOWANCE_KINDS = ['MONTHLY', 'PER_SHIFT'] as const;
export const ADJUSTMENT_KINDS = ['BONUS', 'REIMBURSEMENT', 'DEDUCTION', 'ADVANCE'] as const;
export const PAYROLL_STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'PAID'] as const;

export type PayType = (typeof PAY_TYPES)[number];
export type AllowanceKind = (typeof ALLOWANCE_KINDS)[number];
export type AdjustmentKind = (typeof ADJUSTMENT_KINDS)[number];
export type PayrollStatus = (typeof PAYROLL_STATUSES)[number];

export const STANDARD_SHIFT_HOURS = 8;
export const NEGATIVE_ADJUSTMENTS: AdjustmentKind[] = ['DEDUCTION', 'ADVANCE'];

export const PAY_TYPE_LABELS: Record<PayType, string> = { HOURLY: 'Theo giờ', SHIFT: 'Theo ca', MONTHLY: 'Theo tháng' };

export const PAY_TYPE_UNITS: Record<PayType, string> = { HOURLY: 'giờ', SHIFT: 'ca', MONTHLY: 'tháng' };

export const ALLOWANCE_KIND_LABELS: Record<AllowanceKind, string> = { MONTHLY: 'Mỗi tháng', PER_SHIFT: 'Mỗi ca làm' };

export const ADJUSTMENT_KIND_LABELS: Record<AdjustmentKind, string> = {
  BONUS: 'Thưởng',
  REIMBURSEMENT: 'Hoàn chi phí',
  DEDUCTION: 'Khấu trừ',
  ADVANCE: 'Tạm ứng',
};

export const PAYROLL_STATUS_LABELS: Record<PayrollStatus, string> = {
  DRAFT: 'Bản nháp',
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  PAID: 'Đã trả lương',
};
