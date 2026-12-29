import type {
  CreateUserInput,
  Paginated,
  ResetPasswordInput,
  UpdateUserInput,
  UserQuery,
  UserSummary,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const userApi = {
  list: (query: UserQuery) => http.get<Paginated<UserSummary>>('/users', query),
  create: (input: CreateUserInput) => http.post<UserSummary>('/users', input),
  update: (id: number, input: UpdateUserInput) => http.put<UserSummary>(`/users/${id}`, input),
  updateStatus: (id: number, status: UserSummary['status']) => http.put(`/users/${id}/status`, { status }),
  resetPassword: (id: number, input: ResetPasswordInput) => http.put(`/users/${id}/password`, input),
};
