import {
  LOYALTY_TIERS,
  type LoyaltyTier,
  POINT_VALUE,
  SPEND_PER_POINT,
  TIER_RULES,
  type VoucherKind,
} from '../constants/customers';

export function getLoyaltyTier(spend: number): LoyaltyTier {
  return [...LOYALTY_TIERS].reverse().find((tier) => spend >= TIER_RULES[tier].minSpend) ?? 'MEMBER';
}

export const hasTier = (tier: LoyaltyTier, required: LoyaltyTier) =>
  LOYALTY_TIERS.indexOf(tier) >= LOYALTY_TIERS.indexOf(required);

export const getEarnedPoints = (paidAmount: number, tier: LoyaltyTier) =>
  Math.floor((paidAmount / SPEND_PER_POINT) * TIER_RULES[tier].pointRate);

interface VoucherRule {
  kind: VoucherKind;
  value: number;
  maxDiscount: number | null;
}

export function getVoucherDiscount({ kind, value, maxDiscount }: VoucherRule, subtotal: number, deliveryFee: number) {
  if (kind === 'FREE_SHIP') return Math.min(deliveryFee, maxDiscount ?? deliveryFee);
  const discount = kind === 'PERCENT' ? Math.floor((subtotal * value) / 100) : value;
  return Math.min(discount, maxDiscount ?? discount, subtotal);
}

interface OrderAmounts {
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  pointsUsed: number;
}

export const calculateOrderTotal = ({ subtotal, deliveryFee, discountAmount, pointsUsed }: OrderAmounts) =>
  subtotal + deliveryFee - discountAmount - pointsUsed * POINT_VALUE;

export function splitAmount(amount: number, weights: number[]) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total === 0) return weights.map(() => 0);
  let remaining = amount;
  return weights.map((weight, index) => {
    const share = index === weights.length - 1 ? remaining : Math.floor((amount * weight) / total);
    remaining -= share;
    return share;
  });
}
