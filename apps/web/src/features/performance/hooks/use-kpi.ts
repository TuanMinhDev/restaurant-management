import type { KpiPeriod } from '@restaurant/shared';
import { useQuery } from '@tanstack/react-query';
import { kpiReviewKeys, kpiTemplateKeys, myKpiKeys } from '@/features/workforce/api/workforce.keys';
import { kpiApi } from '../api/kpi.api';

export const useKpiTemplates = () => useQuery({ queryKey: kpiTemplateKeys.lists(), queryFn: kpiApi.listTemplates });

export const useMyKpi = () => useQuery({ queryKey: myKpiKeys.lists(), queryFn: kpiApi.listMine });

export const useKpiReviews = (period: KpiPeriod) =>
  useQuery({ queryKey: kpiReviewKeys.list(period), queryFn: () => kpiApi.listReviews(period) });

export const useKpiReview = (id: number) =>
  useQuery({ queryKey: kpiReviewKeys.detail(id), queryFn: () => kpiApi.getReview(id) });
