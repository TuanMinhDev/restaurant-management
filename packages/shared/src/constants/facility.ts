export const TASK_PRIORITIES = ['LOW', 'NORMAL', 'HIGH'] as const;
export const TASK_STATUSES = ['TODO', 'DOING', 'DONE', 'CANCELLED'] as const;
export const INCIDENT_KINDS = ['EQUIPMENT', 'FOOD_SAFETY', 'CUSTOMER', 'SECURITY', 'INJURY', 'OTHER'] as const;
export const INCIDENT_SEVERITIES = ['MINOR', 'MAJOR', 'CRITICAL'] as const;
export const INCIDENT_STATUSES = ['OPEN', 'PROCESSING', 'RESOLVED'] as const;
export const ASSET_STATUSES = ['ACTIVE', 'BROKEN', 'REPAIRING', 'RETIRED'] as const;
export const MAINTENANCE_KINDS = ['PERIODIC', 'REPAIR'] as const;
export const EXPENSE_CATEGORIES = [
  'RENT',
  'UTILITIES',
  'MARKETING',
  'MAINTENANCE',
  'SUPPLIES',
  'TAX_FEE',
  'DELIVERY',
  'OTHER',
] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type IncidentKind = (typeof INCIDENT_KINDS)[number];
export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];
export type AssetStatus = (typeof ASSET_STATUSES)[number];
export type MaintenanceKind = (typeof MAINTENANCE_KINDS)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = { LOW: 'Thấp', NORMAL: 'Vừa', HIGH: 'Gấp' };

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'Chưa làm',
  DOING: 'Đang làm',
  DONE: 'Đã xong',
  CANCELLED: 'Đã hủy',
};

export const INCIDENT_KIND_LABELS: Record<IncidentKind, string> = {
  EQUIPMENT: 'Thiết bị',
  FOOD_SAFETY: 'An toàn thực phẩm',
  CUSTOMER: 'Khách hàng',
  SECURITY: 'An ninh, mất mát',
  INJURY: 'Tai nạn',
  OTHER: 'Khác',
};

export const INCIDENT_SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  MINOR: 'Nhẹ',
  MAJOR: 'Nặng',
  CRITICAL: 'Khẩn cấp',
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  OPEN: 'Mới báo',
  PROCESSING: 'Đang xử lý',
  RESOLVED: 'Đã xong',
};

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  ACTIVE: 'Đang dùng',
  BROKEN: 'Hỏng',
  REPAIRING: 'Đang sửa',
  RETIRED: 'Đã thanh lý',
};

export const MAINTENANCE_KIND_LABELS: Record<MaintenanceKind, string> = {
  PERIODIC: 'Bảo trì định kỳ',
  REPAIR: 'Sửa chữa',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  RENT: 'Mặt bằng',
  UTILITIES: 'Điện, nước, gas, internet',
  MARKETING: 'Quảng cáo',
  MAINTENANCE: 'Bảo trì, sửa chữa',
  SUPPLIES: 'Vật dụng, văn phòng phẩm',
  TAX_FEE: 'Thuế, phí',
  DELIVERY: 'Giao hàng',
  OTHER: 'Khác',
};
