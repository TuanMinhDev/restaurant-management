import type { LeaveRequest, LeaveRequestInput, Paginated, RequestQuery, ReviewInput } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const leaveApi = {
  list: (query: RequestQuery) => http.get<Paginated<LeaveRequest>>('/leave-requests', query),
  create: (input: LeaveRequestInput) => http.post('/leave-requests', input),
  cancel: (id: number) => http.post(`/leave-requests/${id}/cancel`),
  review: (id: number, input: ReviewInput) =>
    http.post<{ removedShifts: number }>(`/leave-requests/${id}/review`, input),
};
