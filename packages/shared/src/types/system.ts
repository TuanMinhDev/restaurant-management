import type { OrderStatus } from '../constants/orders';

export interface AppNotification {
  id: number;
  orderId: number | null;
  link: string | null;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationList {
  items: AppNotification[];
  unreadCount: number;
}

export interface AuditEntry {
  id: number;
  actor: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  createdAt: string;
}

export interface Overview {
  revenue: number;
  completedOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  refundedAmount: number;
  statusCounts: { status: OrderStatus; count: number }[];
  dailyRevenue: { date: string; revenue: number }[];
  topProducts: { productName: string; imageUrl: string | null; quantity: number; revenue: number }[];
  branchRevenue: { branchName: string; orders: number; revenue: number }[];
}
