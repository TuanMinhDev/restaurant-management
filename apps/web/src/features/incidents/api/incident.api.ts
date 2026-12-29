import type { Incident, IncidentInput, IncidentQuery, Paginated } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const incidentApi = {
  list: (query: IncidentQuery) => http.get<Paginated<Incident>>('/incidents', query),
  report: (input: IncidentInput) => http.post<unknown>('/incidents', input),
  assign: (id: number, assigneeId: number) => http.post(`/incidents/${id}/assign`, { assigneeId }),
  resolve: (id: number, resolution: string) => http.post(`/incidents/${id}/resolve`, { resolution }),
};
