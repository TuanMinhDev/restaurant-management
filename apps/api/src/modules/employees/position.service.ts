import type { Position, positionSchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import { invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';

type PositionInput = z.output<typeof positionSchema>;

const positionSelect = { id: true, name: true, isActive: true } as const;

function rethrowDuplicate(error: unknown): never {
  if (isUniqueViolation(error)) throw invalidField('name', 'Vị trí đã tồn tại');
  throw error;
}

export const listPositions = (): Promise<Position[]> =>
  prisma.position.findMany({ select: positionSelect, orderBy: { id: 'asc' } });

export async function assertPositionsExist(db: DbClient, ids: number[]) {
  const uniqueIds = [...new Set(ids)];
  const count = await db.position.count({ where: { id: { in: uniqueIds } } });
  if (count !== uniqueIds.length) throw invalidField('positionIds', 'Vị trí không tồn tại');
}

export async function createPosition(auth: AuthContext, input: PositionInput) {
  try {
    const position = await prisma.position.create({ data: input, select: positionSelect });
    await recordAudit(prisma, auth, {
      action: 'position.create',
      entity: 'position',
      entityId: position.id,
      after: position,
    });
    return position;
  } catch (error) {
    rethrowDuplicate(error);
  }
}

export async function updatePosition(auth: AuthContext, id: number, input: PositionInput) {
  const before = await prisma.position.findUnique({ where: { id }, select: positionSelect });
  if (!before) throw notFound('Không tìm thấy vị trí');
  try {
    const after = await prisma.position.update({ where: { id }, data: input, select: positionSelect });
    await recordAudit(prisma, auth, { action: 'position.update', entity: 'position', entityId: id, before, after });
    return after;
  } catch (error) {
    rethrowDuplicate(error);
  }
}
