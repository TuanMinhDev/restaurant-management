import {
  type DeliveryPartner,
  ORDER_STATUS_LABELS,
  type OrderStatus,
  PERMISSIONS,
  getNextStaffStatus,
  isBeforeCooking,
  isCancellableByCustomer,
  isOrderClosed,
  type orderQuerySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Order } from '../../generated/prisma/client';
import { badRequest, conflict, forbidden, notFound } from '../../lib/app-error';
import {
  type AuthContext,
  assertBranchAccess,
  assertPermission,
  can,
  getBranchFilter,
  hasBranchAccess,
} from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';
import { publishOrder } from './order.events';
import { toOrderDetail } from './order.mapper';
import { findOrderDetail, findOrders, lockOrder } from './order.repository';
import { transitionOrder } from './order-status';

type OrderQuery = z.output<typeof orderQuerySchema>;

const isStaffOf = (auth: AuthContext, order: Pick<Order, 'branchId'>) =>
  can(auth, PERMISSIONS.ORDER_VIEW) && hasBranchAccess(auth, order.branchId);

export const listOrders = (auth: AuthContext, query: OrderQuery) =>
  findOrders({ branchId: getBranchFilter(auth, query.branchId) }, query);

export const listMyOrders = (auth: AuthContext, query: OrderQuery) => findOrders({ customerId: auth.userId }, query);

export async function getOrder(auth: AuthContext, id: number) {
  const order = await findOrderDetail(prisma, id);
  if (!order) throw notFound('Không tìm thấy đơn hàng');
  const isStaff = isStaffOf(auth, order);
  if (!isStaff && order.customerId !== auth.userId) throw notFound('Không tìm thấy đơn hàng');
  return toOrderDetail(order, isStaff);
}

function assertCanDeliver(order: Order) {
  if (!order.deliveryPartner) {
    throw conflict('Hãy chọn Grab hoặc Xanh SM trước khi giao', 'DELIVERY_PARTNER_REQUIRED');
  }
  if (order.paymentMethod === 'BANK_TRANSFER' && order.paymentStatus === 'UNPAID') {
    throw conflict('Khách chọn chuyển khoản nhưng chưa thanh toán, hãy xác nhận trước khi giao', 'PAYMENT_REQUIRED');
  }
}

export async function setDeliveryPartner(auth: AuthContext, id: number, partner: DeliveryPartner) {
  const order = await prisma.$transaction(async (tx) => {
    const current = await lockOrder(tx, id);
    assertBranchAccess(auth, current.branchId);
    if (current.type !== 'DELIVERY' || isOrderClosed(current.status)) {
      throw conflict('Chỉ chọn được bên giao cho đơn giao hàng chưa kết thúc', 'ORDER_CHANGED');
    }
    return tx.order.update({ where: { id }, data: { deliveryPartner: partner } });
  });
  await publishOrder(order);
}

export async function updateOrderStatus(auth: AuthContext, id: number, status: OrderStatus) {
  const { order, recipients } = await prisma.$transaction(async (tx) => {
    const current = await lockOrder(tx, id);
    assertBranchAccess(auth, current.branchId);
    if (getNextStaffStatus(current.type, current.status) !== status) {
      throw conflict(`Đơn đang ở bước "${ORDER_STATUS_LABELS[current.status]}", hãy tải lại`, 'ORDER_CHANGED');
    }
    if (status === 'DELIVERING') assertCanDeliver(current);
    if (status === 'COMPLETED' && current.paymentStatus !== 'PAID') {
      throw badRequest('Hãy xác nhận đã thu tiền trước khi hoàn thành đơn', 'PAYMENT_REQUIRED');
    }
    return transitionOrder(tx, current, status, { actorId: auth.userId });
  });
  await publishOrder(order, recipients);
}

function assertCanCancel(auth: AuthContext, order: Order) {
  if (isOrderClosed(order.status)) throw conflict('Đơn đã kết thúc, không thể hủy', 'ORDER_CHANGED');
  if (hasBranchAccess(auth, order.branchId) && can(auth, PERMISSIONS.ORDER_CANCEL)) {
    if (!isBeforeCooking(order.status)) assertPermission(auth, PERMISSIONS.ORDER_CANCEL_PREPARED);
    return;
  }
  if (order.customerId !== auth.userId) throw notFound('Không tìm thấy đơn hàng');
  if (!isCancellableByCustomer(order.status)) {
    throw forbidden('Cửa hàng đã nhận đơn, hãy gọi chi nhánh để được hỗ trợ');
  }
}

export async function cancelOrder(auth: AuthContext, id: number, reason: string) {
  const { order, recipients } = await prisma.$transaction(async (tx) => {
    const current = await lockOrder(tx, id);
    assertCanCancel(auth, current);
    const result = await transitionOrder(tx, current, 'CANCELLED', {
      actorId: auth.userId,
      note: reason,
      data: { cancelReason: reason },
    });
    await recordAudit(tx, auth, {
      action: 'order.cancel',
      entity: 'order',
      entityId: id,
      before: { status: current.status },
      after: { status: 'CANCELLED', reason },
    });
    return result;
  });
  await publishOrder(order, recipients);
}
