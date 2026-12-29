import type {
  EmployeeInput,
  EmployeeQuery,
  EmployeeSummary,
  Paginated,
  Position,
  PositionInput,
  Reference,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const employeeApi = {
  list: (query: EmployeeQuery) => http.get<Paginated<EmployeeSummary>>('/employees', query),
  update: (id: number, input: EmployeeInput) => http.put<EmployeeSummary>(`/employees/${id}`, input),
  listCoworkers: (branchId: number) => http.get<Reference[]>('/employees/coworkers', { branchId }),
  listAssignees: (branchId: number) => http.get<Reference[]>('/employees/assignees', { branchId }),
  listPositions: () => http.get<Position[]>('/employees/positions'),
  createPosition: (input: PositionInput) => http.post<Position>('/employees/positions', input),
  updatePosition: (id: number, input: PositionInput) => http.put<Position>(`/employees/positions/${id}`, input),
};
