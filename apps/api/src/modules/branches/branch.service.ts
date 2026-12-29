import { type Branch, type PublicBranch, type branchSchema, getStoreTime, isWithinTimeRange } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Branch as BranchRecord } from '../../generated/prisma/client';
import { invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, getBranchFilter } from '../../lib/auth-context';
import { isUniqueViolation } from '../../lib/prisma-error';
import { emitMenuChanged } from '../../realtime/gateway';
import { recordAudit } from '../audit/audit.service';
import { createSalesWarehouse } from '../inventory/warehouse.service';

type BranchInput = z.output<typeof branchSchema>;

const toBranch = ({ createdAt, updatedAt, ...branch }: BranchRecord): Branch => branch;

export const isBranchOpen = (branch: Pick<BranchRecord, 'openTime' | 'closeTime'>) =>
  isWithinTimeRange(getStoreTime(), branch.openTime, branch.closeTime);

function toPublicBranch(record: BranchRecord): PublicBranch {
  const { code, status, ...branch } = toBranch(record);
  return { ...branch, isOpen: isBranchOpen(record) };
}

export async function getActiveBranch(db: DbClient, id: number) {
  const branch = await db.branch.findFirst({ where: { id, status: 'ACTIVE' } });
  if (!branch) throw notFound('Chi nhánh không tồn tại hoặc đã ngừng hoạt động');
  return branch;
}

export async function listPublicBranches() {
  const branches = await prisma.branch.findMany({ where: { status: 'ACTIVE' }, orderBy: { id: 'asc' } });
  return branches.map(toPublicBranch);
}

export async function listBranches(auth: AuthContext) {
  const branches = await prisma.branch.findMany({ where: { id: getBranchFilter(auth) }, orderBy: { id: 'asc' } });
  return branches.map(toBranch);
}

function rethrowDuplicate(error: unknown): never {
  if (isUniqueViolation(error)) throw invalidField('code', 'Mã chi nhánh đã tồn tại');
  throw error;
}

export async function createBranch(auth: AuthContext, input: BranchInput) {
  try {
    return await prisma.$transaction(async (tx) => {
      const branch = toBranch(await tx.branch.create({ data: input }));
      await createSalesWarehouse(tx, branch);
      await recordAudit(tx, auth, { action: 'branch.create', entity: 'branch', entityId: branch.id, after: branch });
      return branch;
    });
  } catch (error) {
    rethrowDuplicate(error);
  }
}

async function saveBranch(
  auth: AuthContext,
  id: number,
  action: string,
  data: BranchInput | Pick<BranchRecord, 'isAcceptingOrders'>,
) {
  assertBranchAccess(auth, id);
  const branch = await prisma.$transaction(async (tx) => {
    const before = await tx.branch.findUnique({ where: { id } });
    if (!before) throw notFound('Không tìm thấy chi nhánh');
    const after = toBranch(await tx.branch.update({ where: { id }, data }));
    await recordAudit(tx, auth, { action, entity: 'branch', entityId: id, before: toBranch(before), after });
    return after;
  });
  emitMenuChanged({ branchId: id });
  return branch;
}

export async function updateBranch(auth: AuthContext, id: number, input: BranchInput) {
  try {
    return await saveBranch(auth, id, 'branch.update', input);
  } catch (error) {
    rethrowDuplicate(error);
  }
}

export const setAcceptingOrders = (auth: AuthContext, id: number, isAcceptingOrders: boolean) =>
  saveBranch(auth, id, 'branch.toggle_orders', { isAcceptingOrders });
