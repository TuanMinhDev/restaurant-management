import type { OrderQuery } from '@restaurant/shared';
import { createQueryKeys } from '@/lib/create-query-keys';

const keys = createQueryKeys('orders');

export const orderKeys = {
  ...keys,
  mine: (query: OrderQuery) => [...keys.lists(), 'mine', query] as const,
  queue: (branchId: number | null) => [...keys.lists(), 'queue', branchId] as const,
};
