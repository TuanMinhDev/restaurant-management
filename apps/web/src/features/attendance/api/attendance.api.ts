import type {
  AttendanceEntry,
  AttendancePolicyInput,
  AttendanceQuery,
  AttendanceRequest,
  AttendanceRequestInput,
  AttendanceSettings,
  AttendanceSummary,
  AttendanceSummaryQuery,
  AttendanceTimes,
  NetworkInput,
  Paginated,
  RequestQuery,
  ReviewInput,
  TodayShift,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

const BASE = '/attendance';

export type AttendanceAction = 'CHECK_IN' | 'CHECK_OUT';

const ACTION_PATHS: Record<AttendanceAction, string> = { CHECK_IN: 'check-in', CHECK_OUT: 'check-out' };

export const attendanceApi = {
  list: (query: AttendanceQuery) => http.get<Paginated<AttendanceEntry>>(BASE, query),
  getSummary: (query: AttendanceSummaryQuery) => http.get<AttendanceSummary>(`${BASE}/summary`, query),
  listToday: () => http.get<TodayShift[]>(`${BASE}/today`),
  record: (assignmentId: number, action: AttendanceAction) =>
    http.post<AttendanceTimes>(`${BASE}/${ACTION_PATHS[action]}`, { assignmentId }),
  listRequests: (query: RequestQuery) => http.get<Paginated<AttendanceRequest>>(`${BASE}/requests`, query),
  createRequest: (input: AttendanceRequestInput) => http.post(`${BASE}/requests`, input),
  cancelRequest: (id: number) => http.post(`${BASE}/requests/${id}/cancel`),
  reviewRequest: (id: number, input: ReviewInput) => http.post(`${BASE}/requests/${id}/review`, input),
  getSettings: (branchId: number) => http.get<AttendanceSettings>(`${BASE}/settings`, { branchId }),
  updatePolicy: (branchId: number, input: AttendancePolicyInput) =>
    http.put(`${BASE}/settings?branchId=${branchId}`, input),
  addNetwork: (branchId: number, input: NetworkInput) => http.post(`${BASE}/networks?branchId=${branchId}`, input),
  removeNetwork: (id: number) => http.delete(`${BASE}/networks/${id}`),
};
