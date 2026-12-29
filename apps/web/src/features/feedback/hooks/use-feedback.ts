import type { ComplaintQuery, ReviewQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { complaintKeys, reviewKeys, reviewSummaryKeys } from '@/features/service/api/service.keys';
import { feedbackApi } from '../api/feedback.api';

export const useReviews = (query: ReviewQuery) =>
  useQuery({
    queryKey: reviewKeys.list(query),
    queryFn: () => feedbackApi.listReviews(query),
    placeholderData: keepPreviousData,
  });

export const useReviewSummary = (branchId?: number) =>
  useQuery({
    queryKey: reviewSummaryKeys.list({ branchId }),
    queryFn: () => feedbackApi.getReviewSummary(branchId),
  });

export const useMyReview = (orderId: number) =>
  useQuery({ queryKey: reviewKeys.detail(orderId), queryFn: () => feedbackApi.getMyReview(orderId) });

export const useComplaints = (query: ComplaintQuery) =>
  useQuery({
    queryKey: complaintKeys.list(query),
    queryFn: () => feedbackApi.listComplaints(query),
    placeholderData: keepPreviousData,
  });

export const useMyComplaints = () =>
  useQuery({ queryKey: complaintKeys.list({ scope: 'mine' }), queryFn: feedbackApi.listMyComplaints });
