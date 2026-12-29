import { type TableSession, type openTableSchema, type payTableSchema, splitAmount } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Order, Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { findCustomerByPhone } from '../customers/customer.lookup';
import { publishOrder } from '../orders/order.events';
import { orderDetailInclude, toOrderDetail } from '../orders/order.mapper';
import { transitionOrder } from '../orders/order-status';
import { chargeOrder } from '../payments/payment.service';
import { lockBenefits, redeemVoucher, resolveBenefits } from '../promotions/benefit.service';
import { getDiningSession, lockOpenDiningSession } from './dining-session.repository';
import { toVisit, visitInclude } from './floor.service';

export async function findUsableTable(db: DbClient, branchId: number, tableId: number) {
  const table = await db.diningTable.findFirst({ where: { id: tableId, branchId, isActive: true } });
  if (!table) throw invalidField('tableId', 'Bàn không thuộc chi nhánh hoặc đã ngừng dùng');
  return table;
}

const rethrowOccupied = (error: unknown): never => {
  if (isUniqueViolation(error)) throw conflict('Bàn này đang có khách', 'TABLE_OCCUPIED');
  throw error;
};

interface OpenTable {
  branchId: number;
  tableId: number;
  guests: number;
  customerId: number | null;
}

export const createVisit = (tx: DbClient, auth: AuthContext, data: OpenTable) =>
  tx.diningSession
    .create({ data: { ...data, activeTableId: data.tableId, openedById: auth.userId } })
    .catch(rethrowOccupied);

export async function openTable(
  auth: AuthContext,
  { tableId, guests, customerPhone }: z.output<typeof openTableSchema>,
) {
  const table = await prisma.diningTable.findUnique({ where: { id: tableId } });
  if (!table?.isActive) throw notFound('Không tìm thấy bàn');
  assertBranchAccess(auth, table.branchId);
  const customer = await findCustomerByPhone(prisma, customerPhone);
  if (customerPhone && !customer) throw invalidField('customerPhone', 'Số này chưa có tài khoản khách hàng');
  const { id } = await createVisit(prisma, auth, {
    branchId: table.branchId,
    tableId,
    guests,
    customerId: customer?.id ?? null,
  });
  return { id };
}

export async function getTableSession(auth: AuthContext, id: number): Promise<TableSession> {
  const { table, customer, openedBy, branchId } = await getDiningSession(auth, id);
  const [visit, orders] = await Promise.all([
    prisma.diningSession.findUniqueOrThrow({ where: { id }, include: visitInclude }),
    prisma.order.findMany({ where: { diningSessionId: id }, include: orderDetailInclude, orderBy: { id: 'asc' } }),
  ]);
  return {
    ...toVisit(visit),
    branchId,
    table,
    customer: customer && { id: customer.id, name: customer.fullName, phone: customer.phone },
    openedBy: openedBy.fullName,
    orders: orders.map((order) => toOrderDetail(order, true)),
  };
}

export async function moveTable(auth: AuthContext, id: number, tableId: number) {
  await prisma
    .$transaction(async (tx) => {
      await lockOpenDiningSession(tx, id);
      const session = await getDiningSession(auth, id, tx);
      const table = await findUsableTable(tx, session.branchId, tableId);
      await tx.diningSession.update({ where: { id }, data: { tableId, activeTableId: tableId } });
      await recordAudit(tx, auth, {
        action: 'dining.move',
        entity: 'dining_session',
        entityId: id,
        before: { table: session.table.name },
        after: { table: table.name },
      });
    })
    .catch(rethrowOccupied);
}

export async function mergeTables(auth: AuthContext, id: number, targetId: number) {
  if (id === targetId) throw invalidField('targetSessionId', 'Chọn bàn khác để gộp');
  await prisma.$transaction(async (tx) => {
    for (const sessionId of [id, targetId].sort((a, b) => a - b)) await lockOpenDiningSession(tx, sessionId);
    const [source, target] = [await getDiningSession(auth, id, tx), await getDiningSession(auth, targetId, tx)];
    if (source.branchId !== target.branchId) throw invalidField('targetSessionId', 'Hai bàn khác chi nhánh');
    await tx.order.updateMany({ where: { diningSessionId: id }, data: { diningSessionId: targetId } });
    await tx.diningSession.update({
      where: { id },
      data: { status: 'MERGED', activeTableId: null, closedAt: new Date() },
    });
    await tx.diningSession.update({
      where: { id: targetId },
      data: { guests: { increment: source.guests }, customerId: target.customerId ?? source.customerId },
    });
    await recordAudit(tx, auth, {
      action: 'dining.merge',
      entity: 'dining_session',
      entityId: targetId,
      after: { from: source.table.name, to: target.table.name },
    });
  });
}

async function lockSessionOrders(tx: DbClient, sessionId: number) {
  await tx.$queryRaw`SELECT id FROM orders WHERE dining_session_id = ${sessionId} ORDER BY id FOR UPDATE`;
  return tx.order.findMany({ where: { diningSessionId: sessionId }, orderBy: { id: 'asc' } });
}

async function applyTableVoucher(
  tx: Prisma.TransactionClient,
  orders: Order[],
  code: string,
  customerId: number | null,
) {
  const [first] = orders;
  if (!first) return orders;
  const subtotal = orders.reduce((sum, order) => sum + order.subtotal, 0);
  const { voucher, discountAmount } = await resolveBenefits(
    tx,
    { voucherCode: code, pointsUsed: 0 },
    { branchId: first.branchId, type: 'DINE_IN', customerId, subtotal, deliveryFee: 0 },
  );
  if (!voucher) return orders;
  const shares = splitAmount(
    discountAmount,
    orders.map((order) => order.subtotal),
  );
  const discounted: Order[] = [];
  for (const [index, order] of orders.entries()) {
    const share = shares[index] ?? 0;
    discounted.push(
      await tx.order.update({
        where: { id: order.id },
        data: { discountAmount: share, total: order.subtotal - share },
      }),
    );
  }
  await redeemVoucher(tx, voucher, first, discountAmount);
  return discounted;
}

export async function payTable(
  auth: AuthContext,
  id: number,
  { orderIds, method, reference, voucherCode, expectedTotal }: z.output<typeof payTableSchema>,
) {
  const paid = await prisma.$transaction(async (tx) => {
    await lockOpenDiningSession(tx, id);
    const { customerId } = await getSessionCustomer(tx, id);
    await lockBenefits(tx, { voucherCode, pointsUsed: 0 }, customerId);
    const selected = (await lockSessionOrders(tx, id)).filter((order) => orderIds.includes(order.id));
    await getDiningSession(auth, id, tx);
    const isPayable = selected.every(
      ({ paymentStatus, status }) => paymentStatus === 'UNPAID' && status !== 'CANCELLED',
    );
    if (!isPayable || selected.length !== new Set(orderIds).size) {
      throw conflict('Lượt gọi vừa thay đổi, hãy tải lại', 'TABLE_CHANGED');
    }
    const orders = voucherCode ? await applyTableVoucher(tx, selected, voucherCode, customerId) : selected;
    if (orders.reduce((sum, { total }) => sum + total, 0) !== expectedTotal) {
      throw conflict('Số tiền vừa thay đổi, hãy kiểm tra lại', 'PRICE_CHANGED');
    }
    const results: Order[] = [];
    for (const order of orders) results.push(await chargeOrder(tx, auth, order, { method, reference }));
    return results;
  });
  for (const order of paid) await publishOrder(order);
}

async function getSessionCustomer(tx: DbClient, id: number) {
  const [row] = await tx.$queryRaw<{ customer_id: number | null }[]>`
    SELECT customer_id FROM dining_sessions WHERE id = ${id} FOR UPDATE`;
  return { customerId: row?.customer_id ?? null };
}

export async function closeTable(auth: AuthContext, id: number) {
  const completed = await prisma.$transaction(async (tx) => {
    await lockOpenDiningSession(tx, id);
    const orders = (await lockSessionOrders(tx, id)).filter(
      ({ status }) => status !== 'CANCELLED' && status !== 'COMPLETED',
    );
    await getDiningSession(auth, id, tx);
    if (orders.some(({ paymentStatus }) => paymentStatus !== 'PAID')) {
      throw conflict('Bàn còn lượt gọi chưa thanh toán', 'PAYMENT_REQUIRED');
    }
    if (orders.some(({ status }) => status !== 'PREPARED')) throw conflict('Còn món chưa pha xong', 'STILL_COOKING');
    const results: Awaited<ReturnType<typeof transitionOrder>>[] = [];
    for (const order of orders) results.push(await transitionOrder(tx, order, 'COMPLETED', { actorId: auth.userId }));
    await tx.diningSession.update({
      where: { id },
      data: { status: 'CLOSED', activeTableId: null, closedAt: new Date() },
    });
    return results;
  });
  for (const { order, recipients } of completed) await publishOrder(order, recipients);
}
