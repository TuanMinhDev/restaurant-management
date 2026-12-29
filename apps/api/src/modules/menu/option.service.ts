import type { BranchOption, optionAvailabilitySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import { notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { emitMenuChanged } from '../../realtime/gateway';
import { recordAudit } from '../audit/audit.service';

export async function findSoldOutOptions(db: DbClient, branchId: number) {
  const records = await db.branchSoldOutOption.findMany({ where: { branchId }, select: { optionName: true } });
  return new Set(records.map(({ optionName }) => optionName));
}

export async function listBranchOptions(auth: AuthContext, branchId: number): Promise<BranchOption[]> {
  assertBranchAccess(auth, branchId);
  const [groups, soldOut] = await Promise.all([
    prisma.optionGroup.findMany({
      where: { product: { status: 'ACTIVE' } },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { id: 'asc' },
    }),
    findSoldOutOptions(prisma, branchId),
  ]);
  const options = groups.flatMap((group) => group.options.map(({ name }) => ({ name, group })));
  return [...Map.groupBy(options, ({ name }) => name)].map(([name, uses]) => ({
    name,
    groupName: uses[0]!.group.name,
    productCount: new Set(uses.map(({ group }) => group.productId)).size,
    isAvailable: !soldOut.has(name),
  }));
}

export async function setOptionAvailability(
  auth: AuthContext,
  branchId: number,
  { name, isAvailable }: z.output<typeof optionAvailabilitySchema>,
) {
  assertBranchAccess(auth, branchId);
  await prisma.$transaction(async (tx) => {
    if (!(await tx.productOption.count({ where: { name } }))) throw notFound('Không tìm thấy lựa chọn');
    const where = { branchId, optionName: name };
    if (isAvailable) await tx.branchSoldOutOption.deleteMany({ where });
    else await tx.branchSoldOutOption.createMany({ data: [where], skipDuplicates: true });
    await recordAudit(tx, auth, {
      action: isAvailable ? 'option.available' : 'option.sold_out',
      entity: 'branch',
      entityId: branchId,
      after: { name, isAvailable },
    });
  });
  emitMenuChanged({ branchId });
}
