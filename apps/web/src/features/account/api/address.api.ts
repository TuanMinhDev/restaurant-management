import type { CustomerAddress, CustomerAddressInput } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const addressApi = {
  list: () => http.get<CustomerAddress[]>('/addresses'),
  create: (input: CustomerAddressInput) => http.post<CustomerAddress>('/addresses', input),
  update: (id: number, input: CustomerAddressInput) => http.put<CustomerAddress>(`/addresses/${id}`, input),
  remove: (id: number) => http.delete(`/addresses/${id}`),
};
