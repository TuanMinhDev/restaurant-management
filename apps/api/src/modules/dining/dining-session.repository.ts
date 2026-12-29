import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';

const sessionInclude = {
  table: { select: { id: true, name: true } },
  customer: { select: { id: true, fullName: true, phone: true } },
  openedBy: { select: { fullName: true } },
} satisfies Prisma.DiningSessionInclude;

export async function getDiningSession(auth: AuthContext, id: number, db: DbClient = prisma) {
  const session = await db.diningSession.findUnique({ where: { id }, include: sessionInclude });
  if (!session) throw notFound('Không tìm thấy lượt khách');
  assertBranchAccess(auth, session.branchId);
  return session;
}

export async function lockOpenDiningSession(tx: DbClient, id: number) {
  const [row] = await tx.$queryRaw<{ status: string }[]>`
    SELECT status FROM dining_sessions WHERE id = ${id} FOR UPDATE`;
  if (row?.status !== 'OPEN') throw conflict('Bàn này đã được trả hoặc đã gộp, hãy tải lại', 'TABLE_CHANGED');
}
