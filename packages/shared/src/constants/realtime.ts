export const REALTIME_PATH = '/api/realtime';

export const REALTIME_EVENTS = {
  ORDER_CHANGED: 'order.changed',
  MENU_CHANGED: 'menu.changed',
  NOTIFICATION_CREATED: 'notification.created',
} as const;

export interface OrderChangedPayload {
  orderId: number;
  branchId: number;
  isNew: boolean;
}

export interface MenuChangedPayload {
  branchId: number | null;
}
