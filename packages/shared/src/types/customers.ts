import type { ComplaintKind, ComplaintStatus, LoyaltyKind, LoyaltyTier, VoucherKind } from '../constants/customers';
import type { OrderType } from '../constants/orders';
import type { Reference } from './api';
import type { OrderSummary } from './orders';

export interface Voucher {
  id: number;
  code: string;
  name: string;
  kind: VoucherKind;
  value: number;
  maxDiscount: number | null;
  minSubtotal: number;
  branch: Reference | null;
  orderType: OrderType | null;
  minTier: LoyaltyTier;
  isFirstOrder: boolean;
  startsOn: string;
  endsOn: string;
  perCustomerLimit: number;
}

export interface ManagedVoucher extends Voucher {
  customer: Reference | null;
  isPublic: boolean;
  isActive: boolean;
  usageLimit: number | null;
  usedCount: number;
  discountTotal: number;
}

export interface PromotionPreview {
  discountAmount: number;
  pointsUsed: number;
  pointsDiscount: number;
  deliveryFee: number;
  total: number;
}

export interface LoyaltyEntry {
  id: number;
  kind: LoyaltyKind;
  points: number;
  balance: number;
  note: string | null;
  createdAt: string;
}

export interface LoyaltySummary {
  points: number;
  stamps: number;
  tier: LoyaltyTier;
  yearlySpend: number;
  nextTier: LoyaltyTier | null;
  amountToNextTier: number;
  history: LoyaltyEntry[];
}

export interface CustomerLookup extends Reference {
  phone: string;
  points: number;
  tier: LoyaltyTier;
}

export interface CustomerSummary extends CustomerLookup {
  orderCount: number;
  yearlySpend: number;
  lastOrderAt: string | null;
}

export interface OrderReview {
  id: number;
  orderId: number;
  orderCode: string;
  branch: Reference;
  customerName: string;
  rating: number;
  comment: string | null;
  isHidden: boolean;
  reply: string | null;
  repliedBy: string | null;
  createdAt: string;
}

export interface ReviewSummary {
  average: number | null;
  count: number;
  distribution: { rating: number; count: number }[];
}

export interface Complaint {
  id: number;
  branch: Reference;
  orderId: number | null;
  orderCode: string | null;
  customerId: number | null;
  customerName: string;
  customerPhone: string | null;
  kind: ComplaintKind;
  description: string;
  status: ComplaintStatus;
  assignee: Reference | null;
  resolution: string | null;
  voucherCode: string | null;
  createdBy: string;
  createdAt: string;
  resolvedAt: string | null;
}

export interface CustomerDetail extends CustomerSummary {
  note: string | null;
  loyalty: LoyaltyEntry[];
  orders: OrderSummary[];
  reviews: OrderReview[];
  complaints: Complaint[];
  vouchers: ManagedVoucher[];
  favoriteProducts: { productName: string; quantity: number }[];
}
