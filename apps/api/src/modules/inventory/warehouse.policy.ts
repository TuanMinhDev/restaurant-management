import type { PermissionCode } from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, forbidden, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';

export const accessibleWarehouseWhere = (auth: AuthContext): Prisma.WarehouseWhereInput =>
  auth.hasAllBranches
    ? {}
    : { OR: [{ branchId: { in: auth.branchIds } }, { keepers: { some: { userId: auth.userId } } }] };

export async function getWarehouse(auth: AuthContext, id: number, db: DbClient = prisma) {
  const warehouse = await db.warehouse.findUnique({ where: { id } });
  if (!warehouse) throw notFound('Không tìm thấy kho');
  const isAccessible = await db.warehouse.count({ where: { AND: [{ id }, accessibleWarehouseWhere(auth)] } });
  if (!isAccessible) throw forbidden('Bạn không phụ trách kho này');
  return warehouse;
}

export async function getActiveWarehouse(auth: AuthContext, id: number) {
  const warehouse = await getWarehouse(auth, id);
  if (!warehouse.isActive) throw conflict('Kho này đã ngừng sử dụng');
  return warehouse;
}

export async function getAccessibleWarehouseIds(auth: AuthContext) {
  const warehouses = await prisma.warehouse.findMany({ where: accessibleWarehouseWhere(auth), select: { id: true } });
  return new Set(warehouses.map(({ id }) => id));
}

export async function getWarehouseFilter(auth: AuthContext, warehouseId?: number): Promise<Prisma.WarehouseWhereInput> {
  if (warehouseId) await getWarehouse(auth, warehouseId);
  return { AND: [accessibleWarehouseWhere(auth), warehouseId ? { id: warehouseId } : {}] };
}

export async function findWarehouseUserIds(db: DbClient, warehouseId: number, permission: PermissionCode) {
  const users = await db.user.findMany({
    where: {
      status: 'ACTIVE',
      roles: { some: { role: { permissions: { some: { permission: { code: permission } } } } } },
      OR: [
        { warehousesKept: { some: { warehouseId } } },
        { branches: { some: { branch: { warehouses: { some: { id: warehouseId } } } } } },
      ],
    },
    select: { id: true },
  });
  return users.map(({ id }) => id);
}
