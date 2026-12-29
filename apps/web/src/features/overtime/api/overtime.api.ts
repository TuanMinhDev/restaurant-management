import type { OvertimeInput, OvertimeRequest, Paginated, RequestQuery, ReviewInput } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const overtimeApi = {
  list: (query: RequestQuery) => http.get<Paginated<OvertimeRequest>>('/overtime', query),
  create: (input: OvertimeInput) => http.post('/overtime', input),
  cancel: (id: number) => http.post(`/overtime/${id}/cancel`),
  review: (id: number, input: ReviewInput) => http.post(`/overtime/${id}/review`, input),
};
