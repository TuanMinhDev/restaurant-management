import type { ExpenseQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { expenseKeys } from '@/features/service/api/service.keys';
import { expenseApi } from '../api/expense.api';

export const useExpenses = (query: ExpenseQuery) =>
  useQuery({
    queryKey: expenseKeys.list(query),
    queryFn: () => expenseApi.list(query),
    placeholderData: keepPreviousData,
  });
