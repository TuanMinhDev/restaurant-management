import type { InventoryItem } from '@restaurant/shared';

export const findItem = (items: InventoryItem[], id: string | null) => items.find((item) => String(item.id) === id);

export const getUnitNames = (item: InventoryItem | undefined) =>
  item ? [item.unit, ...item.units.map(({ name }) => name)] : [];

export const getUnitFactor = (item: InventoryItem | undefined, unitName: string) =>
  item?.units.find(({ name }) => name === unitName)?.factor ?? 1;

export const getLargestUnit = (item: InventoryItem | undefined) => item?.units.at(-1)?.name ?? item?.unit ?? '';
