export const EMPLOYMENT_STATUSES = ['WORKING', 'PAUSED', 'RESIGNED'] as const;
export const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME'] as const;
export const SCHEDULE_STATUSES = ['DRAFT', 'OPEN', 'PUBLISHED'] as const;
export const SCHEDULE_SOURCES = ['TEMPLATE', 'PREVIOUS_WEEK', 'EMPTY'] as const;
export const REGISTRATION_STATUSES = ['PENDING', 'ASSIGNED', 'STANDBY', 'REJECTED'] as const;
export const SWAP_STATUSES = [
  'PENDING_COWORKER',
  'PENDING_MANAGER',
  'APPROVED',
  'DECLINED',
  'REJECTED',
  'CANCELLED',
] as const;
export const REVIEW_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;
export const LEAVE_TYPES = ['ANNUAL', 'SICK', 'URGENT', 'UNPAID'] as const;
export const ATTENDANCE_REQUEST_KINDS = ['CHECK_IN', 'CHECK_OUT', 'CORRECTION'] as const;
export const HANDOVER_STATUSES = ['PENDING', 'ACCEPTED', 'DISPUTED'] as const;

export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];
export type ScheduleSource = (typeof SCHEDULE_SOURCES)[number];
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];
export type SwapStatus = (typeof SWAP_STATUSES)[number];
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export type LeaveType = (typeof LEAVE_TYPES)[number];
export type AttendanceRequestKind = (typeof ATTENDANCE_REQUEST_KINDS)[number];
export type HandoverStatus = (typeof HANDOVER_STATUSES)[number];

export const WEEKLY_HOURS_WARNING = 48;
export const CHECK_OUT_GRACE_HOURS = 4;

export const EMPLOYMENT_STATUS_LABELS: Record<EmploymentStatus, string> = {
  WORKING: 'Đang làm',
  PAUSED: 'Tạm nghỉ',
  RESIGNED: 'Đã nghỉ việc',
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: 'Toàn thời gian',
  PART_TIME: 'Bán thời gian',
};

export const SCHEDULE_STATUS_LABELS: Record<ScheduleStatus, string> = {
  DRAFT: 'Bản nháp',
  OPEN: 'Đang mở đăng ký',
  PUBLISHED: 'Đã công bố',
};

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  PENDING: 'Chờ xếp',
  ASSIGNED: 'Đã xếp ca',
  STANDBY: 'Dự phòng',
  REJECTED: 'Không xếp',
};

export const SWAP_STATUS_LABELS: Record<SwapStatus, string> = {
  PENDING_COWORKER: 'Chờ đồng nghiệp',
  PENDING_MANAGER: 'Chờ quản lý duyệt',
  APPROVED: 'Đã duyệt',
  DECLINED: 'Đồng nghiệp từ chối',
  REJECTED: 'Quản lý từ chối',
  CANCELLED: 'Đã hủy',
};

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã hủy',
};

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  ANNUAL: 'Nghỉ phép',
  SICK: 'Nghỉ ốm',
  URGENT: 'Nghỉ đột xuất',
  UNPAID: 'Nghỉ không lương',
};

export const ATTENDANCE_REQUEST_LABELS: Record<AttendanceRequestKind, string> = {
  CHECK_IN: 'Vào ca ngoài mạng cửa hàng',
  CHECK_OUT: 'Ra ca ngoài mạng cửa hàng',
  CORRECTION: 'Bổ sung, sửa giờ công',
};

export const HANDOVER_STATUS_LABELS: Record<HandoverStatus, string> = {
  PENDING: 'Chờ nhận ca',
  ACCEPTED: 'Đã nhận ca',
  DISPUTED: 'Chưa khớp',
};
