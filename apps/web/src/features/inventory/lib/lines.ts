import { createUuid } from '@/lib/create-uuid';

export type ItemLine = { key: string; itemId: string | null; quantity: number };

export const createItemLine = (itemId: number | null = null, quantity = 0): ItemLine => ({
  key: createUuid(),
  itemId: itemId ? String(itemId) : null,
  quantity,
});
