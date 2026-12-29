export const CASH_SESSION_STATUSES = ['OPEN', 'CLOSED', 'REVIEWED'] as const;
export const CASH_MOVEMENT_KINDS = ['CASH_IN', 'CASH_OUT'] as const;

export type CashSessionStatus = (typeof CASH_SESSION_STATUSES)[number];
export type CashMovementKind = (typeof CASH_MOVEMENT_KINDS)[number];

export const CASH_SESSION_STATUS_LABELS: Record<CashSessionStatus, string> = {
  OPEN: 'Đang mở',
  CLOSED: 'Chờ quản lý duyệt',
  REVIEWED: 'Đã duyệt',
};

export const CASH_MOVEMENT_KIND_LABELS: Record<CashMovementKind, string> = {
  CASH_IN: 'Thu khác',
  CASH_OUT: 'Chi tiền',
};
