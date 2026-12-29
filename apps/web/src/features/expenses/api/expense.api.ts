import type { Expense, ExpenseInput, ExpenseQuery, Paginated, ReviewInput } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const expenseApi = {
  list: (query: ExpenseQuery) => http.get<Paginated<Expense>>('/expenses', query),
  create: (input: ExpenseInput) => http.post<unknown>('/expenses', input),
  cancel: (id: number) => http.post(`/expenses/${id}/cancel`),
  review: (id: number, input: ReviewInput) => http.post(`/expenses/${id}/review`, input),
};
