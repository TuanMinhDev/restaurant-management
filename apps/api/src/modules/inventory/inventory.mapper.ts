import type { InventoryItem, ItemReference } from '@restaurant/shared';
import type { Prisma } from '../../generated/prisma/client';

export { personSelect, toPerson } from '../../lib/person';

export const itemReferenceSelect = { select: { id: true, code: true, name: true, unit: true } } as const;
export const referenceSelect = { select: { id: true, name: true } } as const;

export const toItemReference = ({ id, code, name, unit }: ItemReference): ItemReference => ({ id, code, name, unit });
export const toNumber = (value: Prisma.Decimal | null) => (value === null ? null : Number(value));

export const inventoryItemInclude = {
  category: referenceSelect,
  defaultSupplier: referenceSelect,
  units: { orderBy: { factor: 'asc' } },
} satisfies Prisma.InventoryItemInclude;

export const toInventoryItem = (
  item: Prisma.InventoryItemGetPayload<{ include: typeof inventoryItemInclude }>,
): InventoryItem => ({
  id: item.id,
  code: item.code,
  name: item.name,
  category: item.category,
  kind: item.kind,
  unit: item.unit,
  units: item.units.map(({ name, factor }) => ({ name, factor: Number(factor) })),
  referenceCost: Number(item.referenceCost),
  tracksExpiry: item.tracksExpiry,
  defaultSupplier: item.defaultSupplier,
  isActive: item.isActive,
});
