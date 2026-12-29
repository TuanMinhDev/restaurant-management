import type { DbClient } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';

interface PriceLine {
  itemId: number;
  unitName: string;
  factor: Prisma.Decimal | number;
  unitPrice: number;
}

export async function recordSupplierPrice(
  db: DbClient,
  supplierId: number,
  { itemId, unitName, factor, unitPrice }: PriceLine,
  reference: string | null,
) {
  if (unitPrice === 0) return;
  const key = { supplierId_itemId: { supplierId, itemId } };
  const current = await db.supplierItem.findUnique({ where: key });
  if (current?.price === unitPrice && current.unitName === unitName) return;
  const data = { unitName, factor, price: unitPrice };
  await db.supplierItem.upsert({ where: key, create: { supplierId, itemId, ...data }, update: data });
  await db.supplierPriceHistory.create({ data: { supplierId, itemId, ...data, reference } });
}
