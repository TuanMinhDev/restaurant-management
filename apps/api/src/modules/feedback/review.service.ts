import {
  type OrderReview,
  PERMISSIONS,
  type ReviewSummary,
  type orderReviewSchema,
  type reviewQuerySchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, getBranchFilter } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect } from '../../lib/person';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { findBranchUserIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';

const LOW_RATING = 2;
const REVIEW_WINDOW_DAYS = 30;
const DAY_MS = 86_400_000;
const RATINGS = [5, 4, 3, 2, 1];

export const reviewInclude = {
  branch: { select: { id: true, name: true } },
  order: { select: { code: true } },
  customer: personSelect,
  repliedBy: personSelect,
} satisfies Prisma.OrderReviewInclude;

export const toReview = (review: Prisma.OrderReviewGetPayload<{ include: typeof reviewInclude }>): OrderReview => ({
  id: review.id,
  orderId: review.orderId,
  orderCode: review.order.code,
  branch: review.branch,
  customerName: review.customer.fullName,
  rating: review.rating,
  comment: review.comment,
  isHidden: review.isHidden,
  reply: review.reply,
  repliedBy: review.repliedBy?.fullName ?? null,
  createdAt: review.createdAt.toISOString(),
});

export async function createReview(auth: AuthContext, input: z.output<typeof orderReviewSchema>) {
  const order = await prisma.order.findFirst({ where: { id: input.orderId, customerId: auth.userId } });
  if (!order) throw notFound('Không tìm thấy đơn hàng');
  if (order.status !== 'COMPLETED' || !order.completedAt) throw conflict('Chỉ đánh giá được đơn đã hoàn thành');
  if (Date.now() - order.completedAt.getTime() > REVIEW_WINDOW_DAYS * DAY_MS) {
    throw conflict(`Đơn đã quá ${REVIEW_WINDOW_DAYS} ngày, không đánh giá được nữa`);
  }
  try {
    await prisma.orderReview.create({ data: { ...input, branchId: order.branchId, customerId: auth.userId } });
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict('Bạn đã đánh giá đơn này');
    throw error;
  }
  if (input.rating > LOW_RATING) return;
  await notify({
    userIds: await findBranchUserIds(prisma, order.branchId, PERMISSIONS.FEEDBACK_MANAGE),
    title: `Khách đánh giá ${input.rating} sao`,
    body: `${order.code}: ${input.comment ?? 'không có nhận xét'}`.slice(0, 255),
    link: '/dashboard/feedback?tab=reviews',
  });
}

export async function getMyReview(auth: AuthContext, orderId: number) {
  const review = await prisma.orderReview.findFirst({
    where: { orderId, customerId: auth.userId },
    include: reviewInclude,
  });
  return review && toReview(review);
}

export async function listReviews(auth: AuthContext, query: z.output<typeof reviewQuerySchema>) {
  const where: Prisma.OrderReviewWhereInput = {
    branchId: getBranchFilter(auth, query.branchId),
    rating: query.maxRating && { lte: query.maxRating },
  };
  const [reviews, total] = await Promise.all([
    prisma.orderReview.findMany({ where, include: reviewInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.orderReview.count({ where }),
  ]);
  return toPaginated(reviews.map(toReview), total, query);
}

export async function getReviewSummary(auth: AuthContext, branchId?: number): Promise<ReviewSummary> {
  const rows = await prisma.orderReview.groupBy({
    by: ['rating'],
    where: { branchId: getBranchFilter(auth, branchId) },
    _count: true,
  });
  const count = rows.reduce((sum, row) => sum + row._count, 0);
  const total = rows.reduce((sum, row) => sum + row.rating * row._count, 0);
  return {
    average: count ? Math.round((total / count) * 10) / 10 : null,
    count,
    distribution: RATINGS.map((rating) => ({ rating, count: rows.find((row) => row.rating === rating)?._count ?? 0 })),
  };
}

async function findManaged(auth: AuthContext, id: number) {
  const review = await prisma.orderReview.findUnique({ where: { id } });
  if (!review) throw notFound('Không tìm thấy đánh giá');
  assertBranchAccess(auth, review.branchId);
  return review;
}

export async function replyToReview(auth: AuthContext, id: number, reply: string) {
  const review = await findManaged(auth, id);
  await prisma.orderReview.update({
    where: { id },
    data: { reply, repliedById: auth.userId, repliedAt: new Date() },
  });
  await notify({
    userIds: [review.customerId],
    title: 'Cửa hàng trả lời đánh giá của bạn',
    body: reply.slice(0, 255),
    link: `/orders/${review.orderId}`,
  });
}

export async function setReviewVisibility(auth: AuthContext, id: number, isHidden: boolean) {
  const review = await findManaged(auth, id);
  await prisma.$transaction(async (tx) => {
    await tx.orderReview.update({ where: { id }, data: { isHidden } });
    await recordAudit(tx, auth, {
      action: isHidden ? 'review.hide' : 'review.show',
      entity: 'review',
      entityId: id,
      before: { isHidden: review.isHidden },
      after: { isHidden },
    });
  });
}
