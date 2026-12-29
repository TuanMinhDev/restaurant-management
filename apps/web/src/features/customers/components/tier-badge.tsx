import { LOYALTY_TIERS, type LoyaltyTier, TIER_RULES } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const TIER_LABELS = Object.fromEntries(LOYALTY_TIERS.map((tier) => [tier, TIER_RULES[tier].label])) as Record<
  LoyaltyTier,
  string
>;

export const TierBadge = createStatusBadge(TIER_LABELS, {
  MEMBER: 'gray',
  SILVER: 'blue',
  GOLD: 'turmeric',
  DIAMOND: 'leaf',
});
