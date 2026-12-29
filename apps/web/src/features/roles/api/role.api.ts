import type { RoleDetail, RoleInput, RoleOption } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const roleApi = {
  list: () => http.get<RoleDetail[]>('/roles'),
  listOptions: () => http.get<RoleOption[]>('/roles/options'),
  create: (input: RoleInput) => http.post<RoleDetail>('/roles', input),
  update: (id: number, input: RoleInput) => http.put<RoleDetail>(`/roles/${id}`, input),
  remove: (id: number) => http.delete(`/roles/${id}`),
};
