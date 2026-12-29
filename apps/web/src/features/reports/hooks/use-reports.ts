import type { MonthlyReportQuery, OverviewQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { reportApi } from '../api/report.api';
import {
  customerReportKeys,
  financeReportKeys,
  reportKeys,
  salesReportKeys,
  workforceReportKeys,
} from '../api/report.keys';

const REFRESH_MS = 60_000;

export const useOverview = (query: OverviewQuery) =>
  useQuery({
    queryKey: reportKeys.list(query),
    queryFn: () => reportApi.getOverview(query),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });

export const useSalesReport = (query: OverviewQuery) =>
  useQuery({
    queryKey: salesReportKeys.list(query),
    queryFn: () => reportApi.getSales(query),
    placeholderData: keepPreviousData,
  });

export const useFinanceReport = (query: MonthlyReportQuery) =>
  useQuery({
    queryKey: financeReportKeys.list(query),
    queryFn: () => reportApi.getFinance(query),
    placeholderData: keepPreviousData,
  });

export const useWorkforceReport = (query: MonthlyReportQuery) =>
  useQuery({
    queryKey: workforceReportKeys.list(query),
    queryFn: () => reportApi.getWorkforce(query),
    placeholderData: keepPreviousData,
  });

export const useCustomerReport = (query: OverviewQuery) =>
  useQuery({
    queryKey: customerReportKeys.list(query),
    queryFn: () => reportApi.getCustomers(query),
    placeholderData: keepPreviousData,
  });
