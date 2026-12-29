import {
  type KpiGenerateResult,
  type KpiReviewSummary,
  getTotalScore,
  type kpiAppealReviewSchema,
  type kpiPeriodSchema,
  type kpiReviewSchema,
  scoreCriterion,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import { conflict, forbidden, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';
import { activeStaffWhere } from '../employees/employee.service';
import { notify } from '../notifications/notification.service';
import { loadMetrics } from './kpi.metrics';
import {
  MY_KPI_LINK,
  type ReviewRecord,
  getPreviousMonth,
  reviewInclude,
  toReview,
  toReviewSummary,
} from './review.repository';

type Period = z.output<typeof kpiPeriodSchema>;

const changed = () => conflict('Phiếu KPI đã đổi trạng thái, hãy tải lại', 'REVIEW_CHANGED');

const isOwnReview = (auth: AuthContext, userId: number) => !auth.hasAllBranches && auth.userId === userId;

function assertNotOwn(auth: AuthContext, userId: number) {
  if (isOwnReview(auth, userId)) throw forbidden('Bạn không thể tự chấm KPI của mình');
}

async function findManaged(auth: AuthContext, id: number, db: DbClient = prisma) {
  const review = await db.kpiReview.findUnique({ where: { id }, include: reviewInclude });
  if (!review) throw notFound('Không tìm thấy phiếu KPI');
  assertBranchAccess(auth, review.branchId);
  return review;
}

export async function listReviews(auth: AuthContext, period: Period): Promise<KpiReviewSummary[]> {
  assertBranchAccess(auth, period.branchId);
  const [reviews, previous] = await Promise.all([
    prisma.kpiReview.findMany({ where: period, include: reviewInclude, orderBy: [{ score: 'desc' }, { id: 'asc' }] }),
    prisma.kpiReview.findMany({
      where: { branchId: period.branchId, month: getPreviousMonth(period.month), status: { not: 'DRAFT' } },
      select: { userId: true, score: true },
    }),
  ]);
  const scores = new Map(previous.map(({ userId, score }) => [userId, score === null ? null : Number(score)]));
  return reviews.map((review) => toReviewSummary(review, scores.get(review.userId) ?? null));
}

export const getReview = async (auth: AuthContext, id: number) => toReview(await findManaged(auth, id));

export async function generateReviews(auth: AuthContext, { branchId, month }: Period): Promise<KpiGenerateResult> {
  assertBranchAccess(auth, branchId);
  const staff = await prisma.user.findMany({
    where: activeStaffWhere(branchId),
    select: {
      id: true,
      fullName: true,
      positions: {
        select: {
          position: {
            select: { kpiTemplates: { where: { isCurrent: true }, include: { criteria: { orderBy: { id: 'asc' } } } } },
          },
        },
      },
    },
    orderBy: { fullName: 'asc' },
  });
  const getMetrics = await loadMetrics(
    prisma,
    branchId,
    month,
    staff.map(({ id }) => id),
  );
  const result: KpiGenerateResult = { created: 0, updated: 0, skipped: [] };
  await prisma.$transaction(async (tx) => {
    const existing = await tx.kpiReview.findMany({ where: { branchId, month }, include: { items: true } });
    for (const { id: userId, fullName, positions } of staff) {
      const template = positions.flatMap(({ position }) => position.kpiTemplates)[0];
      const current = existing.find((review) => review.userId === userId);
      if (isOwnReview(auth, userId) || (current && current.status !== 'DRAFT')) continue;
      if (!template) {
        result.skipped.push(fullName);
        continue;
      }
      const metrics = getMetrics(userId);
      const items = template.criteria.map(({ metric, label, weight, target }) => {
        const kept = current?.items.find((item) => item.metric === metric && item.label === label);
        const actual = metric === 'MANUAL_SCORE' ? (kept?.actual ? Number(kept.actual) : null) : metrics[metric];
        return {
          metric,
          label,
          weight,
          target,
          actual,
          score: scoreCriterion(metric, Number(target), actual),
          note: kept?.note ?? null,
        };
      });
      const data = { templateId: template.id, bonusAmount: template.bonusAmount, score: getTotalScore(items) };
      if (current) await tx.kpiReview.delete({ where: { id: current.id, status: 'DRAFT' } });
      await tx.kpiReview.create({
        data: {
          ...data,
          branchId,
          userId,
          month,
          comment: current?.comment,
          goals: current?.goals,
          appealReason: current?.appealReason,
          appealStatus: current?.appealStatus,
          appealResponse: current?.appealResponse,
          items: { create: items },
        },
      });
      if (current) result.updated += 1;
      else result.created += 1;
    }
  });
  return result;
}

const lockReview = (tx: DbClient, id: number) => tx.$queryRaw`SELECT id FROM kpi_reviews WHERE id = ${id} FOR UPDATE`;

export async function updateReview(auth: AuthContext, id: number, input: z.output<typeof kpiReviewSchema>) {
  return prisma.$transaction(async (tx) => {
    await lockReview(tx, id);
    const review = await findManaged(auth, id, tx);
    assertNotOwn(auth, review.userId);
    if (review.status !== 'DRAFT') throw changed();
    const items = review.items.map((item) => {
      const line = input.items.find((candidate) => candidate.id === item.id);
      const isManual = item.metric === 'MANUAL_SCORE';
      const actual = isManual && line ? line.actual : item.actual === null ? null : Number(item.actual);
      return {
        id: item.id,
        weight: item.weight,
        actual,
        note: line ? line.note : item.note,
        score: scoreCriterion(item.metric, Number(item.target), actual),
      };
    });
    for (const { id: itemId, actual, score, note } of items) {
      await tx.kpiReviewItem.update({ where: { id: itemId }, data: { actual, score, note } });
    }
    const updated = await tx.kpiReview.update({
      where: { id },
      data: { comment: input.comment, goals: input.goals, score: getTotalScore(items), reviewedById: auth.userId },
      include: reviewInclude,
    });
    return toReview(updated, tx);
  });
}

function assertComplete(review: ReviewRecord) {
  if (review.items.some(({ metric, actual }) => metric === 'MANUAL_SCORE' && actual === null)) {
    throw conflict(`${review.user.fullName} còn tiêu chí chưa chấm điểm`, 'REVIEW_INCOMPLETE');
  }
  if (review.score === null) {
    throw conflict(`${review.user.fullName} chưa có số liệu để tính điểm`, 'REVIEW_INCOMPLETE');
  }
}

export async function publishReviews(auth: AuthContext, period: Period, id?: number) {
  assertBranchAccess(auth, period.branchId);
  const published = await prisma.$transaction(async (tx) => {
    const reviews = await tx.kpiReview.findMany({ where: { ...period, id, status: 'DRAFT' }, include: reviewInclude });
    const targets = reviews.filter(({ userId }) => !isOwnReview(auth, userId));
    if (targets.length === 0) throw conflict('Không có phiếu nào để công bố');
    targets.forEach(assertComplete);
    const { count } = await tx.kpiReview.updateMany({
      where: { id: { in: targets.map((review) => review.id) }, status: 'DRAFT' },
      data: { status: 'PUBLISHED', publishedAt: new Date(), reviewedById: auth.userId, acknowledgedAt: null },
    });
    if (count !== targets.length) throw changed();
    await recordAudit(tx, auth, {
      action: 'kpi_review.publish',
      entity: 'kpi_review',
      entityId: id,
      after: { ...period, employees: targets.map(({ user, score }) => ({ name: user.fullName, score })) },
    });
    return targets;
  });
  await notify({
    userIds: published.map(({ userId }) => userId),
    title: `Kết quả KPI tháng ${period.month}`,
    body: 'Quản lý đã công bố đánh giá, hãy xem và phản hồi',
    link: MY_KPI_LINK,
  });
}

export async function publishReview(auth: AuthContext, id: number) {
  const { branchId, month, userId } = await findManaged(auth, id);
  assertNotOwn(auth, userId);
  await publishReviews(auth, { branchId, month }, id);
}

export async function respondAppeal(
  auth: AuthContext,
  id: number,
  { isAccepted, response }: z.output<typeof kpiAppealReviewSchema>,
) {
  const review = await findManaged(auth, id);
  assertNotOwn(auth, review.userId);
  const { count } = await prisma.kpiReview.updateMany({
    where: { id, status: 'PUBLISHED', appealStatus: 'PENDING' },
    data: {
      appealStatus: isAccepted ? 'APPROVED' : 'REJECTED',
      appealResponse: response,
      ...(isAccepted && { status: 'DRAFT' }),
    },
  });
  if (count === 0) throw changed();
  await recordAudit(prisma, auth, {
    action: isAccepted ? 'kpi_appeal.approve' : 'kpi_appeal.reject',
    entity: 'kpi_review',
    entityId: id,
    before: { score: review.score, reason: review.appealReason },
    after: { response },
  });
  await notify({
    userIds: [review.userId],
    title: isAccepted ? 'Khiếu nại KPI được chấp nhận' : 'Khiếu nại KPI không được chấp nhận',
    body: response,
    link: MY_KPI_LINK,
  });
}

export async function lockReviews(auth: AuthContext, period: Period) {
  assertBranchAccess(auth, period.branchId);
  await prisma.$transaction(async (tx) => {
    const reviews = await tx.kpiReview.findMany({ where: period });
    if (reviews.length === 0) throw conflict('Tháng này chưa có phiếu KPI');
    if (reviews.some(({ status }) => status === 'DRAFT')) throw conflict('Còn phiếu chưa công bố');
    if (reviews.some(({ appealStatus }) => appealStatus === 'PENDING')) throw conflict('Còn khiếu nại chưa xử lý');
    const { count } = await tx.kpiReview.updateMany({
      where: { ...period, status: 'PUBLISHED', OR: [{ appealStatus: null }, { appealStatus: { not: 'PENDING' } }] },
      data: { status: 'LOCKED' },
    });
    if (count === 0) throw conflict('KPI tháng này đã chốt');
    if (await tx.kpiReview.count({ where: { ...period, status: { not: 'LOCKED' } } })) throw changed();
    await recordAudit(tx, auth, { action: 'kpi_review.lock', entity: 'kpi_review', after: { ...period, count } });
  });
}
