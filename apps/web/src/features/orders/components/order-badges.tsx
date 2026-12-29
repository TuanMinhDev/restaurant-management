import { Badge } from '@mantine/core';
import { ORDER_STATUS_LABELS, type OrderStatus, PAYMENT_STATUS_LABELS, type PaymentStatus } from '@restaurant/shared';

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: 'orange',
  CONFIRMED: 'blue',
  PREPARING: 'blue',
  PREPARED: 'violet',
  PACKING: 'violet',
  READY: 'teal',
  DELIVERING: 'teal',
  COMPLETED: 'leaf',
  CANCELLED: 'gray',
};

const PAYMENT_COLORS: Record<PaymentStatus, string> = { UNPAID: 'orange', PAID: 'leaf', REFUNDED: 'gray' };

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge color={STATUS_COLORS[status]}>{ORDER_STATUS_LABELS[status]}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge variant="outline" color={PAYMENT_COLORS[status]}>
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}
