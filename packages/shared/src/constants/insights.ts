export const MENU_CLASSES = ['STAR', 'PLOWHORSE', 'PUZZLE', 'DOG'] as const;
export const ANOMALY_KINDS = [
  'REVENUE_DROP',
  'STOCK_LOSS',
  'CANCELLATION',
  'REFUND',
  'CASH_SHORTAGE',
  'COOK_TIME',
  'LATENESS',
  'LOW_RATING',
] as const;
export const ANOMALY_SEVERITIES = ['WARNING', 'CRITICAL'] as const;
export const STAFFING_LEVELS = ['UNDER', 'ENOUGH', 'OVER'] as const;

export type MenuClass = (typeof MENU_CLASSES)[number];
export type AnomalyKind = (typeof ANOMALY_KINDS)[number];
export type AnomalySeverity = (typeof ANOMALY_SEVERITIES)[number];
export type StaffingLevel = (typeof STAFFING_LEVELS)[number];

export const FORECAST_DAYS = 7;
export const FORECAST_WEEKS = 4;
export const DEFAULT_ORDERS_PER_STAFF_HOUR = 15;

export const MENU_CLASS_RULES: Record<MenuClass, { label: string; description: string; advice: string }> = {
  STAR: {
    label: 'Ngôi sao',
    description: 'Bán chạy, lãi cao',
    advice: 'Giữ nguyên chất lượng, đặt ở vị trí nổi bật và luôn đủ nguyên liệu.',
  },
  PLOWHORSE: {
    label: 'Kéo khách',
    description: 'Bán chạy, lãi thấp',
    advice: 'Xem lại định lượng, đàm phán giá nhập hoặc tăng giá nhẹ.',
  },
  PUZZLE: {
    label: 'Tiềm năng',
    description: 'Bán chậm, lãi cao',
    advice: 'Gợi ý khi khách gọi món, đổi ảnh, đổi tên hoặc bán theo combo.',
  },
  DOG: {
    label: 'Cân nhắc bỏ',
    description: 'Bán chậm, lãi thấp',
    advice: 'Bỏ khỏi thực đơn hoặc thay bằng món dùng chung nguyên liệu.',
  },
};

export const ANOMALY_KIND_LABELS: Record<AnomalyKind, string> = {
  REVENUE_DROP: 'Doanh thu giảm',
  STOCK_LOSS: 'Hao hụt kho',
  CANCELLATION: 'Hủy đơn nhiều',
  REFUND: 'Hoàn tiền nhiều',
  CASH_SHORTAGE: 'Thiếu tiền quỹ',
  COOK_TIME: 'Pha chế chậm',
  LATENESS: 'Đi trễ nhiều',
  LOW_RATING: 'Đánh giá thấp',
};

export const ANOMALY_SEVERITY_LABELS: Record<AnomalySeverity, string> = {
  WARNING: 'Cần xem',
  CRITICAL: 'Nghiêm trọng',
};

export const STAFFING_LEVEL_LABELS: Record<StaffingLevel, string> = {
  UNDER: 'Thiếu người',
  ENOUGH: 'Đủ người',
  OVER: 'Dư người',
};
