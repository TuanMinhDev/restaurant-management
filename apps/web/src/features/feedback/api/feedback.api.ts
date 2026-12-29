import type {
  Complaint,
  ComplaintQuery,
  ComplaintResolveInput,
  CustomerComplaintInput,
  OrderReview,
  OrderReviewInput,
  Paginated,
  ReviewQuery,
  ReviewSummary,
  StaffComplaintInput,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const feedbackApi = {
  createReview: (input: OrderReviewInput) => http.post<unknown>('/feedback/reviews', input),
  getMyReview: (orderId: number) => http.get<OrderReview | null>(`/feedback/reviews/orders/${orderId}`),
  listReviews: (query: ReviewQuery) => http.get<Paginated<OrderReview>>('/feedback/reviews', query),
  getReviewSummary: (branchId?: number) => http.get<ReviewSummary>('/feedback/reviews/summary', { branchId }),
  replyToReview: (id: number, reply: string) => http.post(`/feedback/reviews/${id}/reply`, { reply }),
  setReviewVisibility: (id: number, isHidden: boolean) => http.post(`/feedback/reviews/${id}/visibility`, { isHidden }),
  listMyComplaints: () => http.get<Complaint[]>('/feedback/complaints/mine'),
  submitComplaint: (input: CustomerComplaintInput) => http.post<unknown>('/feedback/complaints/mine', input),
  recordComplaint: (input: StaffComplaintInput) => http.post<unknown>('/feedback/complaints', input),
  listComplaints: (query: ComplaintQuery) => http.get<Paginated<Complaint>>('/feedback/complaints', query),
  assignComplaint: (id: number, assigneeId: number) => http.post(`/feedback/complaints/${id}/assign`, { assigneeId }),
  resolveComplaint: (id: number, input: ComplaintResolveInput) =>
    http.post(`/feedback/complaints/${id}/resolve`, input),
};
