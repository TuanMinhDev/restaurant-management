import type { OrderItemInput } from '@restaurant/shared';
import { createQueryKeys } from '@/lib/create-query-keys';

const keys = createQueryKeys('branches');

export const branchKeys = {
  ...keys,
  public: () => [...keys.all, 'public'] as const,
  offers: (items: OrderItemInput[]) => [...keys.all, 'offers', items] as const,
};
