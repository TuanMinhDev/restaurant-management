import type { OrderQuery } from '@restaurant/shared';
import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { orderApi } from '../api/order.api';
import { orderKeys } from '../api/order.keys';

const QUEUE_REFRESH_MS = 20_000;

export const useOrders = (query: OrderQuery) =>
  useQuery({ queryKey: orderKeys.list(query), queryFn: () => orderApi.list(query), placeholderData: keepPreviousData });

export const useMyOrders = (query: OrderQuery) =>
  useQuery({
    queryKey: orderKeys.mine(query),
    queryFn: () => orderApi.listMine(query),
    placeholderData: keepPreviousData,
  });

export const useOrder = (id: number) => useQuery({ queryKey: orderKeys.detail(id), queryFn: () => orderApi.get(id) });

export const useOrderQueue = (branchId: number | null) =>
  useQuery({
    queryKey: orderKeys.queue(branchId),
    queryFn: branchId === null ? skipToken : () => orderApi.getQueue(branchId),
    refetchInterval: QUEUE_REFRESH_MS,
  });
