import type {
  CustomerReport,
  FinanceReport,
  MonthlyReportQuery,
  Overview,
  OverviewQuery,
  SalesReport,
  WorkforceReport,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const reportApi = {
  getOverview: (query: OverviewQuery) => http.get<Overview>('/reports/overview', query),
  getSales: (query: OverviewQuery) => http.get<SalesReport>('/reports/sales', query),
  getFinance: (query: MonthlyReportQuery) => http.get<FinanceReport>('/reports/finance', query),
  getWorkforce: (query: MonthlyReportQuery) => http.get<WorkforceReport>('/reports/workforce', query),
  getCustomers: (query: OverviewQuery) => http.get<CustomerReport>('/reports/customers', query),
};
