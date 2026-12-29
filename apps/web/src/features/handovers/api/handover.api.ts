import type { Handover, HandoverInput, HandoverQuery, HandoverResponseInput, Paginated } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const handoverApi = {
  list: (query: HandoverQuery) => http.get<Paginated<Handover>>('/handovers', query),
  create: (input: HandoverInput) => http.post('/handovers', input),
  respond: (id: number, input: HandoverResponseInput) => http.post(`/handovers/${id}/respond`, input),
  review: (id: number, note: string | null) => http.post(`/handovers/${id}/review`, { note }),
};
