import {
  type KpiReview,
  type KpiReviewSummary,
  addDays,
  getKpiBonus,
  getKpiGrade,
  getMonthRange,
} from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { personSelect, toPerson } from '../../lib/person';

export const KPI_LINK = '/dashboard/kpi?tab=reviews';
export const MY_KPI_LINK = '/dashboard/my-work?tab=kpi';
const HISTORY_MONTHS = 6;

export const reviewInclude = {
  user: personSelect,
  branch: { select: { id: true, name: true } },
  reviewedBy: { select: { fullName: true } },
  template: { select: { position: { select: { name: true } } } },
  items: { orderBy: { id: 'asc' } },
} satisfies Prisma.KpiReviewInclude;

export type ReviewRecord = Prisma.KpiReviewGetPayload<{ include: typeof reviewInclude }>;

const toNullable = (value: Prisma.Decimal | null) => (value === null ? null : Number(value));

export const getPreviousMonth = (month: string) => addDays(getMonthRange(month).from, -1).slice(0, 7);

export function toReviewSummary(review: ReviewRecord, previousScore: number | null = null): KpiReviewSummary {
  const score = toNullable(review.score);
  return {
    id: review.id,
    employee: toPerson(review.user),
    branch: review.branch,
    positionName: review.template.position.name,
    month: review.month,
    status: review.status,
    score,
    grade: score === null ? null : getKpiGrade(score),
    previousScore,
    bonus: getKpiBonus(score, review.bonusAmount),
    appealStatus: review.appealStatus,
    acknowledgedAt: review.acknowledgedAt?.toISOString() ?? null,
  };
}

const findHistory = (review: ReviewRecord, db: DbClient) =>
  db.kpiReview.findMany({
    where: {
      userId: review.userId,
      branchId: review.branchId,
      month: { lte: review.month },
      status: { not: 'DRAFT' },
      score: { not: null },
    },
    select: { month: true, score: true },
    orderBy: { month: 'desc' },
    take: HISTORY_MONTHS,
  });

export async function toReview(review: ReviewRecord, db: DbClient = prisma): Promise<KpiReview> {
  const history = await findHistory(review, db);
  const previous = history.find(({ month }) => month === getPreviousMonth(review.month));
  return {
    ...toReviewSummary(review, toNullable(previous?.score ?? null)),
    comment: review.comment,
    goals: review.goals,
    reviewedBy: review.reviewedBy?.fullName ?? null,
    publishedAt: review.publishedAt?.toISOString() ?? null,
    employeeReply: review.employeeReply,
    appealReason: review.appealReason,
    appealResponse: review.appealResponse,
    items: review.items.map((item) => ({
      id: item.id,
      metric: item.metric,
      label: item.label,
      weight: item.weight,
      target: Number(item.target),
      actual: toNullable(item.actual),
      score: toNullable(item.score),
      note: item.note,
    })),
    history: history.map(({ month, score }) => ({ month, score: Number(score) })).reverse(),
  };
}
