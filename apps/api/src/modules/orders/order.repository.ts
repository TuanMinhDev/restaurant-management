import type { orderQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { notFound } from '../../lib/app-error';
import { getDateFilter } from '../../lib/date-filter';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { orderDetailInclude, orderSummaryInclude, toOrderSummary } from './order.mapper';

export async function lockOrder(tx: Prisma.TransactionClient, id: number) {
  await tx.$queryRaw`SELECT id FROM orders WHERE id = ${id} FOR UPDATE`;
  const order = await tx.order.findUnique({ where: { id } });
  if (!order) throw notFound('Không tìm thấy đơn hàng');
  return order;
}

export const findOrderDetail = (db: DbClient, id: number) =>
  db.order.findUnique({ where: { id }, include: orderDetailInclude });

export async function findOrders(scope: Prisma.OrderWhereInput, query: z.output<typeof orderQuerySchema>) {
  const where: Prisma.OrderWhereInput = {
    AND: [
      scope,
      query.search
        ? {
            OR: [
              { code: { contains: query.search } },
              { customerPhone: { contains: query.search } },
              { customerName: { contains: query.search } },
            ],
          }
        : {},
    ],
    status: query.status,
    type: query.type,
    deliveryPartner: query.deliveryPartner,
    paymentStatus: query.paymentStatus,
    createdAt: getDateFilter(query.from, query.to),
  };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({ where, include: orderSummaryInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.order.count({ where }),
  ]);
  return toPaginated(orders.map(toOrderSummary), total, query);
}
