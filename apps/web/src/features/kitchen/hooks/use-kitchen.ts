import { useQuery } from '@tanstack/react-query';
import { orderKeys } from '@/features/orders/api/order.keys';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { kitchenApi } from '../api/kitchen.api';
import { kitchenKeys } from '../api/kitchen.keys';

const FALLBACK_REFRESH_MS = 30_000;
const invalidateKeys = [kitchenKeys.all, orderKeys.all];

export const useKitchenTickets = (branchId: number) =>
  useQuery({
    queryKey: kitchenKeys.list({ branchId }),
    queryFn: () => kitchenApi.listTickets(branchId),
    refetchInterval: FALLBACK_REFRESH_MS,
  });

export const useUpdateItemStatus = () =>
  useApiMutation({
    mutationFn: ({ itemId, status }: { itemId: number; status: 'COOKING' | 'DONE' }) =>
      kitchenApi.updateItemStatus(itemId, status),
    invalidateKeys,
  });

export const useUpdateTicketStatus = (orderId: number) =>
  useApiMutation({
    mutationFn: (status: 'COOKING' | 'DONE') => kitchenApi.updateTicketStatus(orderId, status),
    invalidateKeys,
  });

export const useRemakeItem = (itemId: number, onSuccess: () => void) =>
  useApiMutation({ mutationFn: (reason: string) => kitchenApi.remakeItem(itemId, reason), invalidateKeys, onSuccess });
