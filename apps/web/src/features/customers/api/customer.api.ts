import type {
  CustomerDetail,
  CustomerLookup,
  CustomerQuery,
  CustomerSummary,
  Paginated,
  PersonalVoucherInput,
  PointAdjustmentInput,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const customerApi = {
  lookup: (phone: string) => http.get<CustomerLookup | null>('/customers/lookup', { phone }),
  list: (query: CustomerQuery) => http.get<Paginated<CustomerSummary>>('/customers', query),
  get: (id: number) => http.get<CustomerDetail>(`/customers/${id}`),
  saveNote: (id: number, note: string) => http.put(`/customers/${id}/note`, { note }),
  adjustPoints: (id: number, input: PointAdjustmentInput) => http.post(`/customers/${id}/points`, input),
  giveVoucher: (id: number, input: PersonalVoucherInput) =>
    http.post<{ code: string }>(`/customers/${id}/vouchers`, input),
};
