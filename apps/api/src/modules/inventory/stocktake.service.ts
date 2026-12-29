import {
  PERMISSIONS,
  type StocktakeDetail,
  type StocktakeSummary,
  roundQuantity,
  type stocktakeCountSchema,
  type stocktakeQuerySchema,
  type stocktakeSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, forbidden, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, can } from '../../lib/auth-context';
import { createDocumentCode } from '../../lib/document-code';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { notify } from '../notifications/notification.service';
import { type ReviewInput, alreadyReviewed, documentLink, notifyApprovers } from './document.service';
import { itemReferenceSelect, personSelect, referenceSelect, toNumber, toPerson } from './inventory.mapper';
import { applyStockChanges, lockBalances } from './stock.engine';
import { findWarehouseUserIds, getActiveWarehouse, getWarehouse, getWarehouseFilter } from './warehouse.policy';

const LINK = documentLink('stocktakes');

const stocktakeInclude = {
  warehouse: referenceSelect,
  category: referenceSelect,
  assignee: personSelect,
  createdBy: personSelect,
  reviewedBy: personSelect,
  items: { include: { item: itemReferenceSelect }, orderBy: { item: { name: 'asc' } } },
} satisfies Prisma.StocktakeInclude;

type StocktakeRecord = Prisma.StocktakeGetPayload<{ include: typeof stocktakeInclude }>;

const getVariance = ({ systemQuantity, countedQuantity }: StocktakeRecord['items'][number]) =>
  countedQuantity === null || systemQuantity === null
    ? 0
    : roundQuantity(Number(countedQuantity) - Number(systemQuantity));

const canSeeSystem = (auth: AuthContext, status: StocktakeRecord['status']) =>
  status !== 'COUNTING' || can(auth, PERMISSIONS.INVENTORY_APPROVE);

const toSummary = (auth: AuthContext, stocktake: StocktakeRecord): StocktakeSummary => ({
  id: stocktake.id,
  code: stocktake.code,
  warehouse: stocktake.warehouse,
  categoryName: stocktake.category?.name ?? null,
  status: stocktake.status,
  assignee: toPerson(stocktake.assignee),
  createdBy: toPerson(stocktake.createdBy),
  reviewedBy: stocktake.reviewedBy?.fullName ?? null,
  note: stocktake.note,
  reviewNote: stocktake.reviewNote,
  itemCount: stocktake.items.length,
  countedCount: stocktake.items.filter(({ countedQuantity }) => countedQuantity !== null).length,
  varianceValue: canSeeSystem(auth, stocktake.status)
    ? stocktake.items.reduce((sum, line) => sum + Math.round(getVariance(line) * Number(line.unitCost)), 0)
    : null,
  createdAt: stocktake.createdAt.toISOString(),
  submittedAt: stocktake.submittedAt?.toISOString() ?? null,
});

const toDetail = (auth: AuthContext, stocktake: StocktakeRecord): StocktakeDetail => {
  const isVisible = canSeeSystem(auth, stocktake.status);
  return {
    ...toSummary(auth, stocktake),
    items: stocktake.items.map((line) => ({
      item: line.item,
      systemQuantity: isVisible ? toNumber(line.systemQuantity) : null,
      countedQuantity: toNumber(line.countedQuantity),
      unitCost: isVisible ? Number(line.unitCost) : null,
      reason: line.reason,
    })),
  };
};

export async function listStocktakes(auth: AuthContext, query: z.output<typeof stocktakeQuerySchema>) {
  const where = { warehouse: await getWarehouseFilter(auth, query.warehouseId), status: query.status };
  const [stocktakes, total] = await Promise.all([
    prisma.stocktake.findMany({ where, include: stocktakeInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.stocktake.count({ where }),
  ]);
  return toPaginated(
    stocktakes.map((stocktake) => toSummary(auth, stocktake)),
    total,
    query,
  );
}

async function findStocktake(auth: AuthContext, id: number, db: DbClient = prisma) {
  const stocktake = await db.stocktake.findUnique({ where: { id }, include: stocktakeInclude });
  if (!stocktake) throw notFound('Không tìm thấy đợt kiểm kê');
  await getWarehouse(auth, stocktake.warehouseId, db);
  return stocktake;
}

export const getStocktake = async (auth: AuthContext, id: number) => toDetail(auth, await findStocktake(auth, id));

export async function createStocktake(auth: AuthContext, input: z.output<typeof stocktakeSchema>) {
  await getActiveWarehouse(auth, input.warehouseId);
  const [assignees, items, open] = await Promise.all([
    findWarehouseUserIds(prisma, input.warehouseId, PERMISSIONS.INVENTORY_MANAGE),
    prisma.inventoryItem.findMany({
      where: {
        categoryId: input.categoryId ?? undefined,
        OR: [{ isActive: true }, { balances: { some: { warehouseId: input.warehouseId, quantity: { not: 0 } } } }],
      },
      select: { id: true },
    }),
    prisma.stocktake.findFirst({
      where: {
        warehouseId: input.warehouseId,
        status: { in: ['COUNTING', 'SUBMITTED'] },
        ...(input.categoryId && { OR: [{ categoryId: null }, { categoryId: input.categoryId }] }),
      },
    }),
  ]);
  if (input.assigneeId !== auth.userId && !assignees.includes(input.assigneeId)) {
    throw invalidField('assigneeId', 'Người này không làm việc với kho');
  }
  if (open) throw conflict(`Kho đang có đợt kiểm kê ${open.code} chưa xong`);
  if (items.length === 0) throw invalidField('categoryId', 'Nhóm hàng này chưa có mặt hàng');
  const stocktake = await prisma.stocktake.create({
    data: {
      ...input,
      code: createDocumentCode('KK'),
      createdById: auth.userId,
      items: { create: items.map(({ id }) => ({ itemId: id })) },
    },
  });
  if (input.assigneeId !== auth.userId) {
    await notify({
      userIds: [input.assigneeId],
      title: 'Bạn được giao kiểm kê',
      body: `${stocktake.code}, ${items.length} mặt hàng`,
      link: LINK,
    });
  }
  return { id: stocktake.id, code: stocktake.code };
}

const lockStocktake = (tx: DbClient, id: number) => tx.$queryRaw`SELECT id FROM stocktakes WHERE id = ${id} FOR UPDATE`;

function assertCounter(auth: AuthContext, stocktake: StocktakeRecord) {
  if (stocktake.status !== 'COUNTING') throw conflict('Đợt kiểm kê đã gửi hoặc đã đóng', 'DOCUMENT_CHANGED');
  if (stocktake.assigneeId !== auth.userId && !can(auth, PERMISSIONS.INVENTORY_APPROVE)) {
    throw forbidden('Đợt kiểm kê này được giao cho người khác');
  }
}

export async function saveCounts(auth: AuthContext, id: number, input: z.output<typeof stocktakeCountSchema>) {
  const { warehouseId } = await findStocktake(auth, id);
  return prisma.$transaction(async (tx) => {
    await lockStocktake(tx, id);
    const balances = await lockBalances(
      tx,
      warehouseId,
      input.items.map(({ itemId }) => itemId),
    );
    const stocktake = await findStocktake(auth, id, tx);
    assertCounter(auth, stocktake);
    for (const { itemId, countedQuantity, reason } of input.items) {
      const line = stocktake.items.find((item) => item.itemId === itemId);
      if (!line) throw conflict('Mặt hàng không thuộc đợt kiểm kê này');
      const isCountChanged = toNumber(line.countedQuantity) !== countedQuantity;
      const balance = balances.get(itemId)!;
      await tx.stocktakeItem.update({
        where: { id: line.id },
        data: {
          reason,
          ...(isCountChanged && {
            countedQuantity,
            systemQuantity: countedQuantity === null ? null : balance.quantity,
            unitCost: balance.averageCost,
          }),
        },
      });
    }
  });
}

export async function submitStocktake(auth: AuthContext, id: number) {
  const target = await findStocktake(auth, id);
  assertCounter(auth, target);
  if (target.items.some(({ countedQuantity }) => countedQuantity === null)) {
    throw conflict('Còn mặt hàng chưa nhập số đếm');
  }
  const unexplained = target.items.find((line) => getVariance(line) !== 0 && !line.reason);
  if (unexplained) throw conflict(`Ghi nguyên nhân chênh lệch của ${unexplained.item.name}`, 'REASON_REQUIRED');
  const { count } = await prisma.stocktake.updateMany({
    where: { id, status: 'COUNTING' },
    data: { status: 'SUBMITTED', submittedAt: new Date() },
  });
  if (count === 0) throw alreadyReviewed();
  await notifyApprovers(auth, {
    warehouseId: target.warehouseId,
    title: 'Kiểm kê chờ duyệt',
    body: `${target.code}, ${target.warehouse.name}`,
    link: LINK,
  });
}

export async function reviewStocktake(auth: AuthContext, id: number, { isApproved, note }: ReviewInput) {
  await findStocktake(auth, id);
  const stocktake = await prisma.$transaction(async (tx) => {
    const { count } = await tx.stocktake.updateMany({
      where: { id, status: 'SUBMITTED' },
      data: isApproved
        ? { status: 'APPROVED', reviewedById: auth.userId, reviewNote: note, reviewedAt: new Date() }
        : { status: 'COUNTING', reviewNote: note, submittedAt: null },
    });
    if (count === 0) throw alreadyReviewed();
    const record = await tx.stocktake.findUniqueOrThrow({ where: { id }, include: stocktakeInclude });
    if (!auth.hasAllBranches && record.assigneeId === auth.userId) {
      throw forbidden('Bạn không thể tự duyệt đợt kiểm kê mình đếm');
    }
    if (isApproved) {
      await applyStockChanges(
        tx,
        { warehouseId: record.warehouseId, reference: record.code, actorId: auth.userId, allowNegative: true },
        record.items.map((line) => ({
          itemId: line.itemId,
          quantity: getVariance(line),
          movement: 'STOCKTAKE' as const,
          note: line.reason,
        })),
      );
    }
    await recordAudit(tx, auth, {
      action: isApproved ? 'stocktake.approve' : 'stocktake.recount',
      entity: 'stocktake',
      entityId: id,
      after: { code: record.code, note, varianceValue: toSummary(auth, record).varianceValue },
    });
    return record;
  });
  await notify({
    userIds: [stocktake.assigneeId].filter((userId) => userId !== auth.userId),
    title: isApproved ? 'Kiểm kê đã được chốt' : 'Cần đếm lại kiểm kê',
    body: note ?? stocktake.code,
    link: LINK,
  });
}

export async function cancelStocktake(auth: AuthContext, id: number, reason: string) {
  const stocktake = await findStocktake(auth, id);
  const { count } = await prisma.stocktake.updateMany({
    where: { id, status: { in: ['COUNTING', 'SUBMITTED'] } },
    data: { status: 'CANCELLED', reviewNote: reason, reviewedById: auth.userId, reviewedAt: new Date() },
  });
  if (count === 0) throw alreadyReviewed();
  await recordAudit(prisma, auth, {
    action: 'stocktake.cancel',
    entity: 'stocktake',
    entityId: id,
    after: { code: stocktake.code, reason },
  });
}
