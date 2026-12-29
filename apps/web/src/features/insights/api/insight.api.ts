import type {
  Anomaly,
  DemandForecast,
  MenuInsight,
  OverviewQuery,
  StaffingInsight,
  StaffingQuery,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const insightApi = {
  listAnomalies: (branchId: number) => http.get<Anomaly[]>('/insights/anomalies', { branchId }),
  getForecast: (branchId: number) => http.get<DemandForecast>('/insights/forecast', { branchId }),
  getMenu: (query: OverviewQuery) => http.get<MenuInsight>('/insights/menu', query),
  getStaffing: (query: StaffingQuery) => http.get<StaffingInsight>('/insights/staffing', query),
};
