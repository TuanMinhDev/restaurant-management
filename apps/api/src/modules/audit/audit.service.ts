import type { AuditEntry, auditQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import type { AuthContext } from '../../lib/auth-context';
import { getDateFilter } from '../../lib/date-filter';
import { toPageArgs, toPaginated } from '../../lib/pagination';

interface AuditInput {
  action: string;
  entity: string;
  entityId?: number;
  before?: unknown;
  after?: unknown;
}

const toJson = (value: unknown) =>
  value === undefined ? undefined : (JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue);

export async function recordAudit(
  db: DbClient,
  actor: Pick<AuthContext, 'userId' | 'ipAddress'>,
  { action, entity, entityId, before, after }: AuditInput,
) {
  await db.auditLog.create({
    data: {
      actorId: actor.userId,
      ipAddress: actor.ipAddress,
      action,
      entity,
      entityId: entityId?.toString(),
      before: toJson(before),
      after: toJson(after),
    },
  });
}

function getActorScope(auth: AuthContext): Prisma.AuditLogWhereInput {
  if (auth.hasAllBranches) return {};
  return {
    OR: [
      { actorId: auth.userId },
      {
        actor: {
          AND: [
            { branches: { some: { branchId: { in: auth.branchIds } } } },
            { branches: { every: { branchId: { in: auth.branchIds } } } },
          ],
        },
      },
    ],
  };
}

export async function listAuditLogs(auth: AuthContext, query: z.output<typeof auditQuerySchema>) {
  const where: Prisma.AuditLogWhereInput = {
    AND: [getActorScope(auth), query.actor ? { actor: { fullName: { contains: query.actor } } } : {}],
    entity: query.entity,
    createdAt: getDateFilter(query.from, query.to),
  };
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { actor: { select: { fullName: true } } },
      orderBy: { id: 'desc' },
      ...toPageArgs(query),
    }),
    prisma.auditLog.count({ where }),
  ]);
  const items = logs.map((log): AuditEntry => ({
    id: log.id,
    actor: log.actor?.fullName ?? null,
    action: log.action,
    entity: log.entity,
    entityId: log.entityId,
    before: log.before,
    after: log.after,
    createdAt: log.createdAt.toISOString(),
  }));
  return toPaginated(items, total, query);
}
