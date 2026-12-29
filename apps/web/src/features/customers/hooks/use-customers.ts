import { type CustomerQuery, phoneSchema } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { customerKeys, customerLookupKeys } from '@/features/service/api/service.keys';
import { customerApi } from '../api/customer.api';

export const useCustomerLookup = (phone: string) =>
  useQuery({
    queryKey: customerLookupKeys.list({ phone }),
    queryFn: () => customerApi.lookup(phone),
    enabled: phoneSchema.safeParse(phone).success,
  });

export const useCustomers = (query: CustomerQuery) =>
  useQuery({
    queryKey: customerKeys.list(query),
    queryFn: () => customerApi.list(query),
    placeholderData: keepPreviousData,
  });

export const useCustomer = (id: number) =>
  useQuery({ queryKey: customerKeys.detail(id), queryFn: () => customerApi.get(id) });
