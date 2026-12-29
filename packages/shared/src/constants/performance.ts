export const KPI_METRICS = [
  'ORDERS_HANDLED',
  'ITEMS_COOKED',
  'AVERAGE_COOK_MINUTES',
  'REMAKE_RATE',
  'ATTENDANCE_RATE',
  'ON_TIME_RATE',
  'WORKED_HOURS',
  'CHECKLIST_DONE',
  'STOCKTAKE_ACCURACY',
  'BRANCH_REVENUE',
  'CUSTOMER_RATING',
  'MANUAL_SCORE',
] as const;
export const KPI_REVIEW_STATUSES = ['DRAFT', 'PUBLISHED', 'LOCKED'] as const;
export const KPI_GRADES = ['A', 'B', 'C', 'D'] as const;

export type KpiMetric = (typeof KPI_METRICS)[number];
export type KpiReviewStatus = (typeof KPI_REVIEW_STATUSES)[number];
export type KpiGrade = (typeof KPI_GRADES)[number];

export const KPI_METRIC_INFO: Record<KpiMetric, { label: string; unit: string; isLowerBetter?: boolean }> = {
  ORDERS_HANDLED: { label: 'Số đơn đã xử lý', unit: 'đơn' },
  ITEMS_COOKED: { label: 'Số ly đã pha', unit: 'ly' },
  AVERAGE_COOK_MINUTES: { label: 'Thời gian pha trung bình', unit: 'phút', isLowerBetter: true },
  REMAKE_RATE: { label: 'Tỷ lệ món làm lại', unit: '%', isLowerBetter: true },
  ATTENDANCE_RATE: { label: 'Tỷ lệ đi làm đủ ca', unit: '%' },
  ON_TIME_RATE: { label: 'Tỷ lệ đúng giờ', unit: '%' },
  WORKED_HOURS: { label: 'Số giờ công', unit: 'giờ' },
  CHECKLIST_DONE: { label: 'Số việc checklist đã làm', unit: 'việc' },
  STOCKTAKE_ACCURACY: { label: 'Tỷ lệ kiểm kê khớp', unit: '%' },
  BRANCH_REVENUE: { label: 'Doanh thu chi nhánh', unit: 'đ' },
  CUSTOMER_RATING: { label: 'Điểm đánh giá của khách', unit: 'sao' },
  MANUAL_SCORE: { label: 'Quản lý chấm điểm', unit: 'điểm' },
};

export const KPI_REVIEW_STATUS_LABELS: Record<KpiReviewStatus, string> = {
  DRAFT: 'Đang chấm',
  PUBLISHED: 'Đã công bố',
  LOCKED: 'Đã chốt',
};

export const KPI_GRADE_RULES: Record<KpiGrade, { label: string; minScore: number; bonusPercent: number }> = {
  A: { label: 'Xuất sắc', minScore: 90, bonusPercent: 100 },
  B: { label: 'Tốt', minScore: 75, bonusPercent: 70 },
  C: { label: 'Đạt', minScore: 60, bonusPercent: 0 },
  D: { label: 'Cần cải thiện', minScore: 0, bonusPercent: 0 },
};
