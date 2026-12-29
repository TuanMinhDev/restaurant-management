import {
  type Asset,
  type AssetDetail,
  PERMISSIONS,
  addDays,
  type assetQuerySchema,
  type assetSchema,
  formatCurrency,
  getStoreDate,
  type maintenanceSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, getBranchFilter } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect } from '../../lib/person';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { findApproverIds } from '../auth/auth.repository';
import { notify } from '../notifications/notification.service';

const HISTORY_LIMIT = 20;

const assetInclude = {
  branch: { select: { id: true, name: true } },
  maintenances: { include: { createdBy: personSelect }, orderBy: { performedOn: 'desc' } },
} satisfies Prisma.AssetInclude;

type AssetRecord = Prisma.AssetGetPayload<{ include: typeof assetInclude }>;

const toAsset = ({ maintenances, createdAt, updatedAt, branchId, ...asset }: AssetRecord): Asset => ({
  ...asset,
  isMaintenanceDue:
    asset.status !== 'RETIRED' && asset.nextMaintenanceOn !== null && asset.nextMaintenanceOn <= getStoreDate(),
  maintenanceCost: maintenances.reduce((sum, { cost }) => sum + cost, 0),
});

export async function listAssets(auth: AuthContext, query: z.output<typeof assetQuerySchema>) {
  const where: Prisma.AssetWhereInput = {
    branchId: getBranchFilter(auth, query.branchId),
    status: query.status,
    ...(query.search && {
      OR: [
        { name: { contains: query.search } },
        { code: { contains: query.search } },
        { groupName: { contains: query.search } },
      ],
    }),
  };
  const [assets, total] = await Promise.all([
    prisma.asset.findMany({
      where,
      include: assetInclude,
      orderBy: [{ nextMaintenanceOn: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
      ...toPageArgs(query),
    }),
    prisma.asset.count({ where }),
  ]);
  return toPaginated(assets.map(toAsset), total, query);
}

export async function listAssetOptions(auth: AuthContext, branchId: number) {
  assertBranchAccess(auth, branchId);
  return prisma.asset.findMany({
    where: { branchId, status: { not: 'RETIRED' } },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}

async function findAsset(auth: AuthContext, id: number) {
  const asset = await prisma.asset.findUnique({ where: { id }, include: assetInclude });
  if (!asset) throw notFound('Không tìm thấy thiết bị');
  assertBranchAccess(auth, asset.branchId);
  return asset;
}

export async function getAsset(auth: AuthContext, id: number): Promise<AssetDetail> {
  const asset = await findAsset(auth, id);
  const incidents = await prisma.incident.findMany({
    where: { assetId: id },
    orderBy: { id: 'desc' },
    take: HISTORY_LIMIT,
  });
  return {
    ...toAsset(asset),
    maintenances: asset.maintenances.map((log) => ({
      id: log.id,
      kind: log.kind,
      performedOn: log.performedOn,
      vendor: log.vendor,
      cost: log.cost,
      note: log.note,
      createdBy: log.createdBy.fullName,
    })),
    incidents: incidents.map(({ occurredAt, id: incidentId, title, severity, status }) => ({
      id: incidentId,
      title,
      severity,
      status,
      occurredAt: occurredAt.toISOString(),
    })),
  };
}

export async function saveAsset(auth: AuthContext, input: z.output<typeof assetSchema>, id?: number) {
  assertBranchAccess(auth, input.branchId);
  if (id) await findAsset(auth, id);
  const data = {
    ...input,
    nextMaintenanceOn:
      input.nextMaintenanceOn ?? (input.maintenanceDays ? addDays(getStoreDate(), input.maintenanceDays) : null),
  };
  try {
    await prisma.$transaction(async (tx) => {
      const asset = id ? await tx.asset.update({ where: { id }, data }) : await tx.asset.create({ data });
      await recordAudit(tx, auth, {
        action: id ? 'asset.update' : 'asset.create',
        entity: 'asset',
        entityId: asset.id,
        after: input,
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw invalidField('code', 'Mã thiết bị đã tồn tại');
    throw error;
  }
}

export async function recordMaintenance(
  auth: AuthContext,
  id: number,
  { method, ...input }: z.output<typeof maintenanceSchema>,
) {
  const asset = await findAsset(auth, id);
  if (asset.status === 'RETIRED') throw conflict('Thiết bị đã thanh lý');
  if (input.performedOn > getStoreDate()) throw invalidField('performedOn', 'Ngày làm không thể ở tương lai');
  await prisma.$transaction(async (tx) => {
    const log = await tx.maintenanceLog.create({ data: { ...input, assetId: id, createdById: auth.userId } });
    await tx.asset.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        ...(input.kind === 'PERIODIC' &&
          asset.maintenanceDays && { nextMaintenanceOn: addDays(input.performedOn, asset.maintenanceDays) }),
      },
    });
    if (input.cost) {
      await tx.expense.create({
        data: {
          branchId: asset.branchId,
          category: 'MAINTENANCE',
          amount: input.cost,
          spentOn: input.performedOn,
          description: `${asset.name}: ${input.note}`.slice(0, 255),
          vendor: input.vendor,
          method,
          maintenanceId: log.id,
          createdById: auth.userId,
        },
      });
    }
  });
  if (!input.cost) return;
  const approvers = await findApproverIds(prisma, asset.branchId, PERMISSIONS.EXPENSE_APPROVE);
  await notify({
    userIds: approvers.filter((userId) => userId !== auth.userId),
    title: 'Chi phí bảo trì chờ duyệt',
    body: `${asset.name}, ${formatCurrency(input.cost)}`,
    link: '/dashboard/expenses',
  });
}
