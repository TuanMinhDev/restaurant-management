import type {
  AssignmentInput,
  AutoAssignResult,
  CreateScheduleInput,
  RegistrationStatus,
  ScheduleBoard,
  ScheduleInfo,
  ScheduleQuery,
  ShiftInput,
  ShiftTemplate,
  ShiftTemplateInput,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

const BASE = '/scheduling';

export const scheduleApi = {
  listTemplates: (branchId: number) => http.get<ShiftTemplate[]>(`${BASE}/templates`, { branchId }),
  createTemplate: (branchId: number, input: ShiftTemplateInput) =>
    http.post<ShiftTemplate>(`${BASE}/templates?branchId=${branchId}`, input),
  updateTemplate: (id: number, input: ShiftTemplateInput) => http.put<ShiftTemplate>(`${BASE}/templates/${id}`, input),
  deleteTemplate: (id: number) => http.delete(`${BASE}/templates/${id}`),
  getBoard: (query: ScheduleQuery) => http.get<ScheduleBoard>(`${BASE}/schedules`, query),
  create: (input: CreateScheduleInput) => http.post<ScheduleInfo>(`${BASE}/schedules`, input),
  open: (id: number, registrationDeadline: string) =>
    http.post(`${BASE}/schedules/${id}/open`, { registrationDeadline }),
  autoAssign: (id: number) => http.post<AutoAssignResult>(`${BASE}/schedules/${id}/auto-assign`),
  publish: (id: number) => http.post(`${BASE}/schedules/${id}/publish`),
  createShift: (scheduleId: number, input: ShiftInput) => http.post(`${BASE}/schedules/${scheduleId}/shifts`, input),
  updateShift: (id: number, input: ShiftInput) => http.put(`${BASE}/shifts/${id}`, input),
  deleteShift: (id: number) => http.delete(`${BASE}/shifts/${id}`),
  assign: (shiftId: number, input: AssignmentInput) => http.post(`${BASE}/shifts/${shiftId}/assignments`, input),
  unassign: (assignmentId: number) => http.delete(`${BASE}/assignments/${assignmentId}`),
  reviewRegistration: (shiftId: number, userId: number, status: RegistrationStatus) =>
    http.put(`${BASE}/shifts/${shiftId}/registrations/${userId}`, { status }),
};
