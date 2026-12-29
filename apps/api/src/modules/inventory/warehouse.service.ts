import { PERMISSIONS, type Warehouse, type warehouseSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { personSelect, referenceSelect, toPerson } from './inventory.mapper';
import { accessibleWarehouseWhere, findWarehouseUserIds, getWarehouse } from './warehouse.policy';

type WarehouseInput = z.output<typeof warehouseSchema>;

const warehouseInclude = {
  branch: referenceSelect,
  keepers: { include: { user: personSelect } },
} satisfies Prisma.WarehouseInclude;

const toWarehouse = (warehouse: Prisma.WarehouseGetPayload<{ include: typeof warehouseInclude }>): Warehouse => ({
  id: warehouse.id,
  code: warehouse.code,
  name: warehouse.name,
  branch: warehouse.branch,
  isSalesDefault: warehouse.isSalesDefault,
  isActive: warehouse.isActive,
  keepers: warehouse.keepers.map(({ user }) => toPerson(user)),
});

async function createBalances(db: DbClient, warehouseId: number) {
  const items = await db.inventoryItem.findMany({ select: { id: true } });
  await db.stockBalance.createMany({ data: items.map((item) => ({ warehouseId, itemId: item.id })) });
}

export async function createSalesWarehouse(db: DbClient, branch: { id: number; name: string }) {
  const warehouse = await db.warehouse.create({
    data: {
      code: `KHO-${branch.id}`,
      name: `Kho ${branch.name}`.slice(0, 120),
      branchId: branch.id,
      isSalesDefault: true,
    },
  });
  await createBalances(db, warehouse.id);
  return warehouse;
}

export async function listWarehouses(auth: AuthContext, isAll: boolean) {
  const warehouses = await prisma.warehouse.findMany({
    where: isAll ? {} : accessibleWarehouseWhere(auth),
    include: warehouseInclude,
    orderBy: [{ isActive: 'desc' }, { branchId: 'asc' }, { id: 'asc' }],
  });
  return warehouses.map(toWarehouse);
}

export async function listWarehousePeople(auth: AuthContext, warehouseId: number) {
  await getWarehouse(auth, warehouseId);
  const ids = await findWarehouseUserIds(prisma, warehouseId, PERMISSIONS.INVENTORY_MANAGE);
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    ...personSelect,
    orderBy: { fullName: 'asc' },
  });
  return users.map(toPerson);
}

async function assertCanDeactivate(db: DbClient, id: number) {
  const [stock, transfers] = await Promise.all([
    db.stockBalance.count({ where: { warehouseId: id, quantity: { not: 0 } } }),
    db.stockTransfer.count({
      where: { status: { in: ['REQUESTED', 'IN_TRANSIT'] }, OR: [{ fromWarehouseId: id }, { toWarehouseId: id }] },
    }),
  ]);
  if (stock || transfers) throw conflict('Kho còn hàng hoặc còn phiếu chuyển chưa xong, chưa ngừng dùng được');
}

export async function saveWarehouse(auth: AuthContext, input: WarehouseInput, id?: number) {
  const { keeperIds, ...data } = input;
  if (data.isSalesDefault && !data.branchId) {
    throw invalidField('isSalesDefault', 'Kho tổng không trừ hàng bán, hãy chọn chi nhánh');
  }
  try {
    return await prisma.$transaction(async (tx) => {
      const before = id ? await tx.warehouse.findUnique({ where: { id }, include: warehouseInclude }) : null;
      if (id && !before) throw notFound('Không tìm thấy kho');
      if (before?.isActive && !data.isActive) await assertCanDeactivate(tx, before.id);
      if (data.isSalesDefault) {
        await tx.warehouse.updateMany({ where: { branchId: data.branchId }, data: { isSalesDefault: false } });
      }
      const saved = before
        ? await tx.warehouse.update({ where: { id: before.id }, data })
        : await tx.warehouse.create({ data });
      await tx.warehouseKeeper.deleteMany({ where: { warehouseId: saved.id } });
      await tx.warehouseKeeper.createMany({ data: keeperIds.map((userId) => ({ warehouseId: saved.id, userId })) });
      if (!before) await createBalances(tx, saved.id);
      const after = toWarehouse(
        await tx.warehouse.findUniqueOrThrow({ where: { id: saved.id }, include: warehouseInclude }),
      );
      await recordAudit(tx, auth, {
        action: before ? 'warehouse.update' : 'warehouse.create',
        entity: 'warehouse',
        entityId: saved.id,
        before: before ? toWarehouse(before) : undefined,
        after,
      });
      return after;
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw invalidField('code', 'Mã kho đã tồn tại');
    throw error;
  }
}
