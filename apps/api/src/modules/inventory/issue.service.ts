import {
  STOCK_ISSUE_KIND_LABELS,
  type StockIssue,
  type documentQuerySchema,
  type stockIssueSchema,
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
  assertSupplier,
  documentLink,
  getDocumentWhere,
  getReviewData,
  notifyApprovers,
  notifyReviewed,
} from './document.service';
import { itemReferenceSelect, personSelect, referenceSelect, toPerson } from './inventory.mapper';
import { getActiveItems } from './item.service';
import { applyStockChanges } from './stock.engine';
import { getActiveWarehouse, getWarehouse } from './warehouse.policy';

const issueInclude = {
  warehouse: referenceSelect,
  supplier: referenceSelect,
  createdBy: personSelect,
  reviewedBy: personSelect,
  items: { include: { item: itemReferenceSelect }, orderBy: { id: 'asc' } },
} satisfies Prisma.StockIssueInclude;

const toIssue = (issue: Prisma.StockIssueGetPayload<{ include: typeof issueInclude }>): StockIssue => ({
  id: issue.id,
  code: issue.code,
  warehouse: issue.warehouse,
  kind: issue.kind,
  status: issue.status,
  supplier: issue.supplier,
  recipient: issue.recipient,
  reason: issue.reason,
  createdBy: toPerson(issue.createdBy),
  reviewedBy: issue.reviewedBy?.fullName ?? null,
  reviewNote: issue.reviewNote,
  createdAt: issue.createdAt.toISOString(),
  items: issue.items.map(({ item, lotId, quantity }) => ({ item, lotId, quantity: Number(quantity) })),
});

export async function listIssues(auth: AuthContext, query: z.output<typeof documentQuerySchema>) {
  const where = await getDocumentWhere(auth, query);
  const [issues, total] = await Promise.all([
    prisma.stockIssue.findMany({ where, include: issueInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.stockIssue.count({ where }),
  ]);
  return toPaginated(issues.map(toIssue), total, query);
}

export async function createIssue(auth: AuthContext, input: z.output<typeof stockIssueSchema>) {
  await getActiveWarehouse(auth, input.warehouseId);
  await getActiveItems(
    prisma,
    input.items.map(({ itemId }) => itemId),
  );
  const supplierId = input.kind === 'SUPPLIER_RETURN' ? input.supplierId : null;
  if (supplierId) await assertSupplier(prisma, supplierId);
  const { items, ...data } = input;
  const issue = await prisma.stockIssue.create({
    data: { ...data, supplierId, code: createDocumentCode('PX'), createdById: auth.userId, items: { create: items } },
  });
  await notifyApprovers(auth, {
    warehouseId: issue.warehouseId,
    title: 'Phiếu xuất kho chờ duyệt',
    body: `${issue.code}, ${STOCK_ISSUE_KIND_LABELS[issue.kind]}`,
    link: documentLink('issues'),
  });
  return { id: issue.id, code: issue.code };
}

export async function reviewIssue(auth: AuthContext, id: number, review: ReviewInput) {
  const target = await prisma.stockIssue.findUnique({ where: { id }, select: { warehouseId: true } });
  if (!target) throw notFound('Không tìm thấy phiếu xuất');
  await getWarehouse(auth, target.warehouseId);
  const issue = await prisma.$transaction(async (tx) => {
    const { count } = await tx.stockIssue.updateMany({
      where: { id, status: 'PENDING' },
      data: getReviewData(auth, review),
    });
    if (count === 0) throw alreadyReviewed();
    const record = await tx.stockIssue.findUniqueOrThrow({ where: { id }, include: { items: true } });
    assertCanReview(auth, record.createdById);
    if (review.isApproved) {
      await applyStockChanges(
        tx,
        { warehouseId: record.warehouseId, reference: record.code, actorId: auth.userId },
        record.items.map(({ itemId, lotId, quantity }) => ({
          itemId,
          lotId,
          quantity: -Number(quantity),
          movement: record.kind,
          note: record.reason,
        })),
      );
    }
    await recordAudit(tx, auth, {
      action: review.isApproved ? 'stock_issue.approve' : 'stock_issue.reject',
      entity: 'stock_issue',
      entityId: id,
      after: { code: record.code, kind: record.kind, reason: record.reason, note: review.note },
    });
    return record;
  });
  await notifyReviewed(auth, { ...issue, link: documentLink('issues') }, review);
}
