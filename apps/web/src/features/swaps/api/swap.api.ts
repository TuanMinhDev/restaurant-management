import type {
  Paginated,
  RequestQuery,
  ReviewInput,
  ShiftSwap,
  ShiftSwapInput,
  SwapCandidate,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const swapApi = {
  list: (query: RequestQuery) => http.get<Paginated<ShiftSwap>>('/shift-swaps', query),
  listCandidates: (assignmentId: number) => http.get<SwapCandidate[]>('/shift-swaps/candidates', { assignmentId }),
  create: (input: ShiftSwapInput) => http.post('/shift-swaps', input),
  cancel: (id: number) => http.post(`/shift-swaps/${id}/cancel`),
  respond: (id: number, isAccepted: boolean) => http.post(`/shift-swaps/${id}/respond`, { isAccepted }),
  review: (id: number, input: ReviewInput) => http.post(`/shift-swaps/${id}/review`, input),
};
