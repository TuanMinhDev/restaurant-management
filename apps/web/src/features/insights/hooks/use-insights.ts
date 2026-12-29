import type { OverviewQuery, StaffingQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { insightApi } from '../api/insight.api';
import { anomalyKeys, forecastKeys, menuInsightKeys, staffingKeys } from '../api/insight.keys';

export const useAnomalies = (branchId: number) =>
  useQuery({ queryKey: anomalyKeys.list({ branchId }), queryFn: () => insightApi.listAnomalies(branchId) });

export const useForecast = (branchId: number) =>
  useQuery({ queryKey: forecastKeys.list({ branchId }), queryFn: () => insightApi.getForecast(branchId) });

export const useMenuInsight = (query: OverviewQuery) =>
  useQuery({
    queryKey: menuInsightKeys.list(query),
    queryFn: () => insightApi.getMenu(query),
    placeholderData: keepPreviousData,
  });

export const useStaffing = (query: StaffingQuery) =>
  useQuery({
    queryKey: staffingKeys.list(query),
    queryFn: () => insightApi.getStaffing(query),
    placeholderData: keepPreviousData,
  });
