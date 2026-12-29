import type {
  KpiAppealReviewInput,
  KpiGenerateResult,
  KpiPeriod,
  KpiReview,
  KpiReviewInput,
  KpiReviewSummary,
  KpiTemplate,
  KpiTemplateInput,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const kpiApi = {
  listTemplates: () => http.get<KpiTemplate[]>('/kpi/templates'),
  saveTemplate: (positionId: number, input: KpiTemplateInput) => http.put(`/kpi/templates/${positionId}`, input),
  listMine: () => http.get<KpiReview[]>('/kpi/mine'),
  acknowledge: (id: number, reply: string | null) => http.post(`/kpi/mine/${id}/acknowledge`, { reply }),
  appeal: (id: number, reason: string) => http.post(`/kpi/mine/${id}/appeal`, { reason }),
  listReviews: (period: KpiPeriod) => http.get<KpiReviewSummary[]>('/kpi/reviews', period),
  getReview: (id: number) => http.get<KpiReview>(`/kpi/reviews/${id}`),
  updateReview: (id: number, input: KpiReviewInput) => http.put<KpiReview>(`/kpi/reviews/${id}`, input),
  generate: (period: KpiPeriod) => http.post<KpiGenerateResult>('/kpi/reviews/generate', period),
  publishAll: (period: KpiPeriod) => http.post('/kpi/reviews/publish', period),
  lock: (period: KpiPeriod) => http.post('/kpi/reviews/lock', period),
  publish: (id: number) => http.post(`/kpi/reviews/${id}/publish`),
  respondAppeal: (id: number, input: KpiAppealReviewInput) => http.post(`/kpi/reviews/${id}/appeal`, input),
};
