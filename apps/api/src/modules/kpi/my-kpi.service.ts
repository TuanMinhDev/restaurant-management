import { type KpiReview, PERMISSIONS } from '@restaurant/shared';
import { prisma } from '../../config/database';
import { conflict, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { findApproverIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';
import { KPI_LINK, reviewInclude, toReview } from './review.repository';

const RECENT_LIMIT = 12;

export async function listMyReviews(auth: AuthContext): Promise<KpiReview[]> {
  const reviews = await prisma.kpiReview.findMany({
    where: { userId: auth.userId, status: { not: 'DRAFT' } },
    include: reviewInclude,
    orderBy: [{ month: 'desc' }, { id: 'desc' }],
    take: RECENT_LIMIT,
  });
  return Promise.all(reviews.map((review) => toReview(review)));
}

export async function acknowledgeReview(auth: AuthContext, id: number, reply: string | null) {
  const { count } = await prisma.kpiReview.updateMany({
    where: { id, userId: auth.userId, status: { not: 'DRAFT' }, acknowledgedAt: null },
    data: { acknowledgedAt: new Date(), employeeReply: reply },
  });
  if (count === 0) throw conflict('Phiếu KPI đã được xác nhận hoặc đã thay đổi', 'REVIEW_CHANGED');
}

export async function appealReview(auth: AuthContext, id: number, reason: string) {
  const review = await prisma.kpiReview.findFirst({ where: { id, userId: auth.userId, status: { not: 'DRAFT' } } });
  if (!review) throw notFound('Không tìm thấy phiếu KPI');
  if (review.status === 'LOCKED') throw conflict('KPI tháng này đã chốt, không khiếu nại được nữa');
  const { count } = await prisma.kpiReview.updateMany({
    where: { id, status: 'PUBLISHED', appealStatus: null },
    data: { appealStatus: 'PENDING', appealReason: reason },
  });
  if (count === 0) throw conflict('Bạn đã khiếu nại phiếu này');
  const reviewers = await findApproverIds(prisma, review.branchId, PERMISSIONS.KPI_REVIEW);
  await notify({
    userIds: reviewers.filter((userId) => userId !== auth.userId),
    title: 'Khiếu nại KPI mới',
    body: `${auth.fullName}: ${reason}`.slice(0, 255),
    link: KPI_LINK,
  });
}
