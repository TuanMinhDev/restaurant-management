import {
  ORDER_TYPE_LABELS,
  type OrderStatus,
  PERMISSIONS,
  type PermissionCode,
  formatCurrency,
} from '@restaurant/shared';
import type { DbClient } from '../../config/database';
import type { Order } from '../../generated/prisma/client';
import { emitNotification, emitOrderChanged } from '../../realtime/gateway';
import { findBranchUserIds } from '../auth/auth.repository';
import { createNotifications } from '../notifications/notification.service';

const CUSTOMER_MESSAGES: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: 'Cửa hàng đã xác nhận đơn của bạn',
  READY: 'Đơn của bạn đã sẵn sàng',
  DELIVERING: 'Đơn của bạn đang được giao',
  COMPLETED: 'Đơn đã hoàn thành, cảm ơn bạn',
  CANCELLED: 'Đơn của bạn đã bị hủy',
};

const STAFF_MESSAGES: Partial<Record<OrderStatus, { permission: PermissionCode; title: string }>> = {
  PENDING: { permission: PERMISSIONS.ORDER_UPDATE, title: 'Có đơn mới chờ xác nhận' },
  CONFIRMED: { permission: PERMISSIONS.KITCHEN_UPDATE, title: 'Có đơn mới cần pha' },
  PREPARED: { permission: PERMISSIONS.ORDER_UPDATE, title: 'Đơn đã pha xong' },
  CANCELLED: { permission: PERMISSIONS.KITCHEN_UPDATE, title: 'Đơn đã bị hủy' },
};

export async function notifyOrderStatus(db: DbClient, order: Order, actorId: number): Promise<number[]> {
  const recipients: number[] = [];
  const customerMessage = CUSTOMER_MESSAGES[order.status];
  if (order.customerId && order.customerId !== actorId && customerMessage) {
    recipients.push(order.customerId);
    await createNotifications(db, {
      userIds: [order.customerId],
      orderId: order.id,
      title: `Đơn ${order.code}`,
      body: customerMessage,
    });
  }
  const staffMessage = STAFF_MESSAGES[order.status];
  if (staffMessage) {
    const branchUserIds = await findBranchUserIds(db, order.branchId, staffMessage.permission);
    const userIds = branchUserIds.filter((id) => id !== actorId && id !== order.customerId);
    recipients.push(...userIds);
    await createNotifications(db, {
      userIds,
      orderId: order.id,
      title: staffMessage.title,
      body: `${order.code} · ${ORDER_TYPE_LABELS[order.type]} · ${formatCurrency(order.total)}`,
    });
  }
  return recipients;
}

export function publishOrder(order: Order, recipients: number[] = [], isNew = false) {
  emitOrderChanged({ orderId: order.id, branchId: order.branchId, isNew }, order.customerId);
  emitNotification(recipients);
}
