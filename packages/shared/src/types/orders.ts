import type {
  DeliveryPartner,
  KitchenStatus,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
} from '../constants/orders';
import type { Reference } from './api';

export interface OrderItemOption {
  groupName: string;
  optionName: string;
  extraPrice: number;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  note: string | null;
  kitchenStatus: KitchenStatus;
  options: OrderItemOption[];
}

export interface OrderSummary {
  id: number;
  code: string;
  queueNumber: number | null;
  isTakeaway: boolean;
  type: OrderType;
  deliveryPartner: DeliveryPartner | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  customerName: string;
  customerPhone: string | null;
  tableName: string | null;
  total: number;
  itemCount: number;
  itemsPreview: string;
  imageUrls: string[];
  branch: Reference;
  createdAt: string;
}

export interface OrderStatusEntry {
  id: number;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  changedBy: string | null;
  createdAt: string;
}

export interface PaymentEntry {
  id: number;
  kind: 'CHARGE' | 'REFUND';
  method: PaymentMethod;
  amount: number;
  reference: string | null;
  reason: string | null;
  createdAt: string;
}

export interface BankAccount {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface OrderDetail extends OrderSummary {
  deliveryAddress: string | null;
  note: string | null;
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  voucherCode: string | null;
  pointsUsed: number;
  cancelReason: string | null;
  bankAccount: BankAccount | null;
  hasReview: boolean;
  items: OrderItem[];
  history: OrderStatusEntry[];
  payments: PaymentEntry[];
}

export interface KitchenItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  note: string | null;
  options: string[];
  status: KitchenStatus;
  startedAt: string | null;
  preparedBy: string | null;
  remakeCount: number;
  remakeReason: string | null;
}

export interface KitchenTicket {
  orderId: number;
  code: string;
  queueNumber: number | null;
  isTakeaway: boolean;
  type: OrderType;
  deliveryPartner: DeliveryPartner | null;
  tableName: string | null;
  note: string | null;
  confirmedAt: string;
  items: KitchenItem[];
}

export interface QueueEntry {
  orderId: number;
  code: string;
  queueNumber: number;
  type: OrderType;
  customerName: string;
  paymentStatus: PaymentStatus;
}

export interface OrderQueue {
  preparing: QueueEntry[];
  ready: QueueEntry[];
}

export interface CreatedOrder {
  id: number;
  code: string;
  queueNumber: number | null;
}
