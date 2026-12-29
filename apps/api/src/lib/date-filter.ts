import { endOfStoreDay, startOfStoreDay } from '@restaurant/shared';

export function getDateFilter(from?: string, to?: string) {
  if (!from && !to) return undefined;
  return { ...(from && { gte: startOfStoreDay(from) }), ...(to && { lte: endOfStoreDay(to) }) };
}
