import {
  type FloorArea,
  type TableVisit,
  type diningAreaSchema,
  type diningTableSchema,
  endOfStoreDay,
  getStoreDate,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';

export const visitInclude = {
  customer: { select: { fullName: true } },
  orders: { where: { status: { not: 'CANCELLED' } }, select: { total: true, paymentStatus: true, status: true } },
} satisfies Prisma.DiningSessionInclude;

const COOKING_STATUSES = ['PENDING', 'CONFIRMED', 'PREPARING'];

export const toVisit = (session: Prisma.DiningSessionGetPayload<{ include: typeof visitInclude }>): TableVisit => ({
  id: session.id,
  guests: session.guests,
  customerName: session.customer?.fullName ?? null,
  openedAt: session.openedAt.toISOString(),
  total: session.orders.reduce((sum, { total }) => sum + total, 0),
  unpaidAmount: session.orders.reduce(
    (sum, { total, paymentStatus }) => sum + (paymentStatus === 'UNPAID' ? total : 0),
    0,
  ),
  orderCount: session.orders.length,
  cookingCount: session.orders.filter(({ status }) => COOKING_STATUSES.includes(status)).length,
});

export async function getFloor(auth: AuthContext, branchId: number): Promise<FloorArea[]> {
  assertBranchAccess(auth, branchId);
  const areas = await prisma.diningArea.findMany({
    where: { branchId },
    include: {
      tables: {
        include: {
          activeSession: { include: visitInclude },
          reservations: {
            where: {
              status: 'CONFIRMED',
              endsAt: { gte: new Date() },
              startsAt: { lte: endOfStoreDay(getStoreDate()) },
            },
            orderBy: { startsAt: 'asc' },
            take: 1,
          },
        },
        orderBy: { id: 'asc' },
      },
    },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
  return areas.map(({ id, name, sortOrder, tables }) => ({
    id,
    name,
    sortOrder,
    tables: tables.map(({ activeSession, reservations: [next], ...table }) => ({
      id: table.id,
      areaId: table.areaId,
      name: table.name,
      seats: table.seats,
      isActive: table.isActive,
      visit: activeSession && toVisit(activeSession),
      nextReservation: next
        ? { id: next.id, customerName: next.customerName, guests: next.guests, startsAt: next.startsAt.toISOString() }
        : null,
    })),
  }));
}

const rethrowDuplicate =
  (message: string) =>
  (error: unknown): never => {
    if (isUniqueViolation(error)) throw invalidField('name', message);
    throw error;
  };

export async function saveArea(auth: AuthContext, input: z.output<typeof diningAreaSchema>, id?: number) {
  assertBranchAccess(auth, input.branchId);
  await prisma
    .$transaction(async (tx) => {
      if (id && !(await tx.diningArea.count({ where: { id, branchId: input.branchId } }))) {
        throw notFound('Không tìm thấy khu vực');
      }
      const area = id
        ? await tx.diningArea.update({ where: { id }, data: input })
        : await tx.diningArea.create({ data: input });
      await recordAudit(tx, auth, {
        action: id ? 'dining_area.update' : 'dining_area.create',
        entity: 'dining_area',
        entityId: area.id,
        after: input,
      });
    })
    .catch(rethrowDuplicate('Khu vực này đã có'));
}

export async function deleteArea(auth: AuthContext, id: number) {
  const area = await prisma.diningArea.findUnique({ where: { id }, include: { _count: { select: { tables: true } } } });
  if (!area) throw notFound('Không tìm thấy khu vực');
  assertBranchAccess(auth, area.branchId);
  if (area._count.tables) throw conflict('Khu vực còn bàn, hãy chuyển bàn sang khu khác trước');
  await prisma.diningArea.delete({ where: { id } });
}

export async function saveTable(auth: AuthContext, input: z.output<typeof diningTableSchema>, id?: number) {
  const area = await prisma.diningArea.findUnique({ where: { id: input.areaId } });
  if (!area) throw invalidField('areaId', 'Chọn khu vực');
  assertBranchAccess(auth, area.branchId);
  const data = { ...input, branchId: area.branchId };
  await prisma
    .$transaction(async (tx) => {
      if (id) {
        const current = await tx.diningTable.findUnique({ where: { id }, include: { activeSession: true } });
        if (current?.branchId !== area.branchId) throw notFound('Không tìm thấy bàn');
        if (!input.isActive && current.activeSession) throw conflict('Bàn đang có khách, chưa ngừng dùng được');
      }
      const table = id ? await tx.diningTable.update({ where: { id }, data }) : await tx.diningTable.create({ data });
      await recordAudit(tx, auth, {
        action: id ? 'dining_table.update' : 'dining_table.create',
        entity: 'dining_table',
        entityId: table.id,
        after: input,
      });
    })
    .catch(rethrowDuplicate('Tên bàn đã có tại chi nhánh này'));
}
