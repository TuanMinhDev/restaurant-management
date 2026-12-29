export const LOYALTY_TIERS = ['MEMBER', 'SILVER', 'GOLD', 'DIAMOND'] as const;
export const LOYALTY_KINDS = ['EARN', 'REDEEM', 'RETURN', 'REVOKE', 'ADJUST'] as const;
export const VOUCHER_KINDS = ['PERCENT', 'AMOUNT', 'FREE_SHIP'] as const;
export const COMPLAINT_KINDS = ['FOOD', 'SERVICE', 'DELIVERY', 'BILLING', 'OTHER'] as const;
export const COMPLAINT_STATUSES = ['OPEN', 'PROCESSING', 'RESOLVED', 'REJECTED'] as const;

export type LoyaltyTier = (typeof LOYALTY_TIERS)[number];
export type LoyaltyKind = (typeof LOYALTY_KINDS)[number];
export type VoucherKind = (typeof VOUCHER_KINDS)[number];
export type ComplaintKind = (typeof COMPLAINT_KINDS)[number];
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const POINT_VALUE = 1000;
export const SPEND_PER_POINT = 20_000;
export const TIER_PERIOD_DAYS = 365;

export const TIER_RULES: Record<LoyaltyTier, { label: string; minSpend: number; pointRate: number }> = {
  MEMBER: { label: 'Thành viên', minSpend: 0, pointRate: 1 },
  SILVER: { label: 'Bạc', minSpend: 2_000_000, pointRate: 1.2 },
  GOLD: { label: 'Vàng', minSpend: 5_000_000, pointRate: 1.5 },
  DIAMOND: { label: 'Kim cương', minSpend: 15_000_000, pointRate: 2 },
};

export const LOYALTY_KIND_LABELS: Record<LoyaltyKind, string> = {
  EARN: 'Tích điểm',
  REDEEM: 'Dùng điểm',
  RETURN: 'Trả lại điểm',
  REVOKE: 'Thu hồi điểm',
  ADJUST: 'Điều chỉnh',
};

export const VOUCHER_KIND_LABELS: Record<VoucherKind, string> = {
  PERCENT: 'Giảm theo phần trăm',
  AMOUNT: 'Giảm số tiền',
  FREE_SHIP: 'Miễn phí giao hàng',
};

export const COMPLAINT_KIND_LABELS: Record<ComplaintKind, string> = {
  FOOD: 'Món ăn',
  SERVICE: 'Phục vụ',
  DELIVERY: 'Giao hàng',
  BILLING: 'Thanh toán',
  OTHER: 'Khác',
};

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  OPEN: 'Mới',
  PROCESSING: 'Đang xử lý',
  RESOLVED: 'Đã giải quyết',
  REJECTED: 'Không chấp nhận',
};

export const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABELS: Record<Gender, string> = { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' };

export const STAMPS_PER_FREE_CUP = 10;
export const FREE_CUP_VALUE = 45_000;
export const FREE_CUP_VALID_DAYS = 30;
export const BIRTHDAY_GIFT = { percent: 50, maxDiscount: 40_000 } as const;
