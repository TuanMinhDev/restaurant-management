import type { KpiTemplate, kpiTemplateSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { recordAudit } from '../audit/audit.service';

const positionInclude = {
  kpiTemplates: {
    where: { isCurrent: true },
    include: { criteria: { orderBy: { id: 'asc' } }, createdBy: { select: { fullName: true } } },
  },
} satisfies Prisma.PositionInclude;

export async function listKpiTemplates(): Promise<KpiTemplate[]> {
  const positions = await prisma.position.findMany({
    where: { isActive: true },
    include: positionInclude,
    orderBy: { name: 'asc' },
  });
  return positions.map(({ id, name, kpiTemplates: [template] }) => ({
    position: { id, name },
    version: template?.version ?? null,
    bonusAmount: template?.bonusAmount ?? 0,
    updatedAt: template?.createdAt.toISOString() ?? null,
    updatedBy: template?.createdBy.fullName ?? null,
    criteria:
      template?.criteria.map(({ metric, label, weight, target }) => ({
        metric,
        label,
        weight,
        target: Number(target),
      })) ?? [],
  }));
}

export async function saveKpiTemplate(
  auth: AuthContext,
  positionId: number,
  { bonusAmount, criteria }: z.output<typeof kpiTemplateSchema>,
) {
  await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<unknown[]>`SELECT id FROM positions WHERE id = ${positionId} FOR UPDATE`;
    if (locked.length === 0) throw notFound('Không tìm thấy vị trí');
    const latest = await tx.kpiTemplate.findFirst({ where: { positionId }, orderBy: { version: 'desc' } });
    await tx.kpiTemplate.updateMany({ where: { positionId, isCurrent: true }, data: { isCurrent: false } });
    const version = (latest?.version ?? 0) + 1;
    await tx.kpiTemplate.create({
      data: { positionId, version, bonusAmount, createdById: auth.userId, criteria: { create: criteria } },
    });
    await recordAudit(tx, auth, {
      action: 'kpi_template.update',
      entity: 'kpi_template',
      entityId: positionId,
      after: { version, bonusAmount, criteria },
    });
  });
}
