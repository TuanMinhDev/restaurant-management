export const RESERVATION_STATUSES = ['PENDING', 'CONFIRMED', 'SEATED', 'CANCELLED', 'NO_SHOW'] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const ACTIVE_RESERVATION_STATUSES: ReservationStatus[] = ['PENDING', 'CONFIRMED'];
export const DEFAULT_VISIT_MINUTES = 90;

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã giữ bàn',
  SEATED: 'Đã nhận bàn',
  CANCELLED: 'Đã hủy',
  NO_SHOW: 'Khách không đến',
};
