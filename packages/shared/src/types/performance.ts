import type { KpiGrade, KpiMetric, KpiReviewStatus } from '../constants/performance';
import type { ReviewStatus } from '../constants/workforce';
import type { Reference } from './api';

export interface KpiCriterion {
  metric: KpiMetric;
  label: string;
  weight: number;
  target: number;
}

export interface KpiTemplate {
  position: Reference;
  version: number | null;
  bonusAmount: number;
  updatedAt: string | null;
  updatedBy: string | null;
  criteria: KpiCriterion[];
}

export interface KpiReviewItem extends KpiCriterion {
  id: number;
  actual: number | null;
  score: number | null;
  note: string | null;
}

export interface KpiReviewSummary {
  id: number;
  employee: Reference;
  branch: Reference;
  positionName: string;
  month: string;
  status: KpiReviewStatus;
  score: number | null;
  grade: KpiGrade | null;
  previousScore: number | null;
  bonus: number;
  appealStatus: ReviewStatus | null;
  acknowledgedAt: string | null;
}

export interface KpiReview extends KpiReviewSummary {
  comment: string | null;
  goals: string | null;
  reviewedBy: string | null;
  publishedAt: string | null;
  employeeReply: string | null;
  appealReason: string | null;
  appealResponse: string | null;
  items: KpiReviewItem[];
  history: { month: string; score: number }[];
}

export interface KpiGenerateResult {
  created: number;
  updated: number;
  skipped: string[];
}
