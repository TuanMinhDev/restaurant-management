import type {
  CheckoutInput,
  ConfirmPaymentInput,
  CounterOrderInput,
  CreatedOrder,
  DeliveryPartner,
  OrderDetail,
  OrderQuery,
  OrderQueue,
  OrderStatus,
  OrderSummary,
  Paginated,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const orderApi = {
  list: (query: OrderQuery) => http.get<Paginated<OrderSummary>>('/orders', query),
  listMine: (query: OrderQuery) => http.get<Paginated<OrderSummary>>('/orders/mine', query),
  getQueue: (branchId: number) => http.get<OrderQueue>('/orders/queue', { branchId }),
  get: (id: number) => http.get<OrderDetail>(`/orders/${id}`),
  checkout: (input: CheckoutInput) => http.post<CreatedOrder>('/orders', input),
  createCounter: (input: CounterOrderInput) => http.post<CreatedOrder>('/orders/counter', input),
  updateStatus: (id: number, status: OrderStatus) => http.put(`/orders/${id}/status`, { status }),
  setDeliveryPartner: (id: number, partner: DeliveryPartner) => http.put(`/orders/${id}/delivery-partner`, { partner }),
  cancel: (id: number, reason: string) => http.post(`/orders/${id}/cancel`, { reason }),
  confirmPayment: (id: number, input: ConfirmPaymentInput) => http.post(`/payments/orders/${id}/confirm`, input),
  refund: (id: number, reason: string) => http.post(`/payments/orders/${id}/refund`, { reason }),
};
