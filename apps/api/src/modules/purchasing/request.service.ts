import {
  PERMISSIONS,
  type PurchaseRequest,
  type documentQuerySchema,
  type purchaseRequestSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { notFound } from '../../lib/app-error';
import { type AuthContext, assertCanReview } from '../../lib/auth-context';
import { createDocumentCode } from '../../lib/document-code';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import {
  type ReviewInput,
  alreadyReviewed,
  getDocumentWhere,
  getReviewData,
  notifyReviewed,
} from '../inventory/document.service';
import { itemReferenceSelect, personSelect, referenceSelect, toPerson } from '../inventory/inventory.mapper';
import { getActiveItems } from '../inventory/item.service';
import { findWarehouseUserIds, getActiveWarehouse, getWarehouse } from '../inventory/warehouse.policy';
import { notify } from '../notifications/notification.service';

const LINK = '/dashboard/purchasing?tab=requests';

const requestInclude = {
  warehouse: referenceSelect,
  createdBy: personSelect,
  reviewedBy: personSelect,
  items: { include: { item: itemReferenceSelect }, orderBy: { id: 'asc' } },
} satisfies Prisma.PurchaseRequestInclude;

const toRequest = (request: Prisma.PurchaseRequestGetPayload<{ include: typeof requestInclude }>): PurchaseRequest => ({
  id: request.id,
  code: request.code,
  warehouse: request.warehouse,
  status: request.status,
  neededOn: request.neededOn,
  reason: request.reason,
  createdBy: toPerson(request.createdBy),
  reviewedBy: request.reviewedBy?.fullName ?? null,
  reviewNote: request.reviewNote,
  createdAt: request.createdAt.toISOString(),
  items: request.items.map(({ item, quantity }) => ({ item, quantity: Number(quantity) })),
});

export async function listPurchaseRequests(auth: AuthContext, query: z.output<typeof documentQuerySchema>) {
  const where = await getDocumentWhere(auth, query);
  const [requests, total] = await Promise.all([
    prisma.purchaseRequest.findMany({ where, include: requestInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.purchaseRequest.count({ where }),
  ]);
  return toPaginated(requests.map(toRequest), total, query);
}

export async function createPurchaseRequest(auth: AuthContext, input: z.output<typeof purchaseRequestSchema>) {
  await getActiveWarehouse(auth, input.warehouseId);
  await getActiveItems(
    prisma,
    input.items.map(({ itemId }) => itemId),
  );
  const { items, ...data } = input;
  const request = await prisma.purchaseRequest.create({
    data: { ...data, code: createDocumentCode('DX'), createdById: auth.userId, items: { create: items } },
  });
  const approvers = await findWarehouseUserIds(prisma, input.warehouseId, PERMISSIONS.PURCHASE_APPROVE);
  await notify({
    userIds: approvers.filter((id) => id !== auth.userId),
    title: 'Đề xuất mua hàng chờ duyệt',
    body: `${request.code}, ${items.length} mặt hàng, ${auth.fullName} lập`,
    link: LINK,
  });
  return { id: request.id, code: request.code };
}

export async function reviewPurchaseRequest(auth: AuthContext, id: number, review: ReviewInput) {
  const target = await prisma.purchaseRequest.findUnique({ where: { id } });
  if (!target) throw notFound('Không tìm thấy đề xuất');
  await getWarehouse(auth, target.warehouseId);
  assertCanReview(auth, target.createdById);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.purchaseRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: getReviewData(auth, review),
    });
    if (count === 0) throw alreadyReviewed();
    await recordAudit(tx, auth, {
      action: review.isApproved ? 'purchase_request.approve' : 'purchase_request.reject',
      entity: 'purchase_request',
      entityId: id,
      after: { code: target.code, note: review.note },
    });
  });
  await notifyReviewed(auth, { ...target, link: LINK }, review);
}
