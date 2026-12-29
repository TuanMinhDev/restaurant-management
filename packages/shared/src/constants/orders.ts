export const ORDER_TYPES = ['PICKUP', 'DELIVERY', 'COUNTER', 'DINE_IN'] as const;
export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'PREPARED',
  'PACKING',
  'READY',
  'DELIVERING',
  'COMPLETED',
  'CANCELLED',
] as const;
export const KITCHEN_STATUSES = ['QUEUED', 'COOKING', 'DONE'] as const;
export const DELIVERY_PARTNERS = ['GRAB', 'XANH_SM'] as const;
export const PAYMENT_METHODS = ['CASH', 'BANK_TRANSFER'] as const;
export const PAYMENT_STATUSES = ['UNPAID', 'PAID', 'REFUNDED'] as const;

export type OrderType = (typeof ORDER_TYPES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type KitchenStatus = (typeof KITCHEN_STATUSES)[number];
export type DeliveryPartner = (typeof DELIVERY_PARTNERS)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ORDER_FLOWS: Record<OrderType, OrderStatus[]> = {
  PICKUP: ['PENDING', 'CONFIRMED', 'PREPARING', 'PREPARED', 'PACKING', 'READY', 'COMPLETED'],
  DELIVERY: ['PENDING', 'CONFIRMED', 'PREPARING', 'PREPARED', 'PACKING', 'READY', 'DELIVERING', 'COMPLETED'],
  COUNTER: ['CONFIRMED', 'PREPARING', 'PREPARED', 'COMPLETED'],
  DINE_IN: ['CONFIRMED', 'PREPARING', 'PREPARED', 'COMPLETED'],
};

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  PICKUP: 'Đến lấy',
  DELIVERY: 'Giao hàng',
  COUNTER: 'Tại quầy',
  DINE_IN: 'Tại bàn',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Chờ pha chế',
  PREPARING: 'Đang pha chế',
  PREPARED: 'Đã pha xong',
  PACKING: 'Đang đóng gói',
  READY: 'Sẵn sàng',
  DELIVERING: 'Đang giao',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

export const DELIVERY_PARTNER_LABELS: Record<DeliveryPartner, string> = { GRAB: 'Grab', XANH_SM: 'Xanh SM' };

export const KITCHEN_STATUS_LABELS: Record<KitchenStatus, string> = {
  QUEUED: 'Chờ làm',
  COOKING: 'Đang làm',
  DONE: 'Đã xong',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = { CASH: 'Tiền mặt', BANK_TRANSFER: 'Chuyển khoản' };

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: 'Chưa thanh toán',
  PAID: 'Đã thanh toán',
  REFUNDED: 'Đã hoàn tiền',
};

interface ServiceInfo {
  type: OrderType;
  isTakeaway: boolean;
  deliveryPartner: DeliveryPartner | null;
}

export function getServiceLabel({ type, isTakeaway, deliveryPartner }: ServiceInfo) {
  if (type === 'COUNTER') return isTakeaway ? 'Mang đi' : 'Uống tại quán';
  if (type === 'DELIVERY' && deliveryPartner) return `Giao ${DELIVERY_PARTNER_LABELS[deliveryPartner]}`;
  return ORDER_TYPE_LABELS[type];
}

const KITCHEN_DRIVEN: OrderStatus[] = ['PREPARING', 'PREPARED'];
const BEFORE_COOKING: OrderStatus[] = ['PENDING', 'CONFIRMED'];
const CLOSED: OrderStatus[] = ['COMPLETED', 'CANCELLED'];

export function getNextStatus(type: OrderType, status: OrderStatus): OrderStatus | null {
  const flow = ORDER_FLOWS[type];
  const index = flow.indexOf(status);
  return index < 0 ? null : (flow[index + 1] ?? null);
}

export function getNextStaffStatus(type: OrderType, status: OrderStatus): OrderStatus | null {
  const next = getNextStatus(type, status);
  return next && !KITCHEN_DRIVEN.includes(next) ? next : null;
}

export const isOrderClosed = (status: OrderStatus) => CLOSED.includes(status);
export const isBeforeCooking = (status: OrderStatus) => BEFORE_COOKING.includes(status);
export const isCancellableByCustomer = (status: OrderStatus) => status === 'PENDING';
