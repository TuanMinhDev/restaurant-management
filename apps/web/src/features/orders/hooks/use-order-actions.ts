import type { ConfirmPaymentInput, DeliveryPartner, OrderStatus } from '@restaurant/shared';
import { kitchenKeys } from '@/features/kitchen/api/kitchen.keys';
import { ORDER_LINKED_KEYS } from '@/features/service/api/service.keys';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { orderApi } from '../api/order.api';
import { orderKeys } from '../api/order.keys';

const invalidateKeys = [orderKeys.all, kitchenKeys.all, ...ORDER_LINKED_KEYS];

export const useUpdateOrderStatus = (orderId: number) =>
  useApiMutation({ mutationFn: (status: OrderStatus) => orderApi.updateStatus(orderId, status), invalidateKeys });

export const useSetDeliveryPartner = (orderId: number) =>
  useApiMutation({
    mutationFn: (partner: DeliveryPartner) => orderApi.setDeliveryPartner(orderId, partner),
    invalidateKeys,
  });

export const useCancelOrder = (orderId: number, onSuccess: () => void) =>
  useApiMutation({
    mutationFn: (reason: string) => orderApi.cancel(orderId, reason),
    invalidateKeys,
    successMessage: 'Đã hủy đơn',
    onSuccess,
  });

export const useConfirmPayment = (orderId: number, onSuccess: () => void) =>
  useApiMutation({
    mutationFn: (input: ConfirmPaymentInput) => orderApi.confirmPayment(orderId, input),
    invalidateKeys,
    successMessage: 'Đã ghi nhận thanh toán',
    onSuccess,
  });

export const useRefundPayment = (orderId: number, onSuccess: () => void) =>
  useApiMutation({
    mutationFn: (reason: string) => orderApi.refund(orderId, reason),
    invalidateKeys,
    successMessage: 'Đã ghi nhận hoàn tiền',
    onSuccess,
  });
