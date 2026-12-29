import type { BankTransferQuery, CashSessionQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { cashHistoryKeys, cashSessionKeys, transferPaymentKeys } from '@/features/service/api/service.keys';
import { cashierApi } from '../api/cashier.api';

export const useCurrentCashSession = (branchId: number) =>
  useQuery({ queryKey: cashSessionKeys.list({ branchId }), queryFn: () => cashierApi.getCurrent(branchId) });

export const useCashSessions = (query: CashSessionQuery) =>
  useQuery({
    queryKey: cashHistoryKeys.list(query),
    queryFn: () => cashierApi.list(query),
    placeholderData: keepPreviousData,
  });

export const useCashSession = (id: number) =>
  useQuery({ queryKey: cashHistoryKeys.detail(id), queryFn: () => cashierApi.get(id) });

export const useTransfers = (query: BankTransferQuery) =>
  useQuery({ queryKey: transferPaymentKeys.list(query), queryFn: () => cashierApi.listTransfers(query) });
