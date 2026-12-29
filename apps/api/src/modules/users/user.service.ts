import { ROLES, type createUserSchema, type updateUserSchema, type userQuerySchema } from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import { badRequest, invalidField, notFound } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { toPaginated } from '../../lib/pagination';
import { hashPassword } from '../../lib/password';
import { isUniqueViolation, isUniqueViolationOn } from '../../lib/prisma-error';
import { signalAccessChanged } from '../sync/signal.service';
import { recordAudit } from '../audit/audit.service';
import { assertCanAssign, assertCanManageUser, assertKeepsAdmin } from './user.policy';
import { findUser, findUsers, toUserSummary } from './user.repository';

async function getManagedUser(db: DbClient, auth: AuthContext, id: number) {
  const user = await findUser(db, id);
  if (!user) throw notFound('Không tìm thấy tài khoản');
  assertCanManageUser(auth, user);
  return user;
}

function rethrowDuplicate(error: unknown): never {
  if (isUniqueViolationOn(error, 'phone')) throw invalidField('phone', 'Số điện thoại đã được sử dụng');
  if (isUniqueViolation(error)) throw invalidField('email', 'Email đã được sử dụng');
  throw error;
}

const toLinks = ({ roleIds, branchIds }: { roleIds: number[]; branchIds: number[] }) => ({
  roles: { create: [...new Set(roleIds)].map((roleId) => ({ roleId })) },
  branches: { create: [...new Set(branchIds)].map((branchId) => ({ branchId })) },
});

export async function listUsers(auth: AuthContext, query: z.output<typeof userQuerySchema>) {
  const [users, total] = await findUsers(auth, query);
  return toPaginated(users.map(toUserSummary), total, query);
}

export async function createUser(auth: AuthContext, input: z.output<typeof createUserSchema>) {
  await assertCanAssign(prisma, auth, input);
  const passwordHash = await hashPassword(input.password);
  const { fullName, phone, email } = input;
  try {
    return await prisma.$transaction(async (tx) => {
      const { id } = await tx.user.create({ data: { fullName, phone, email, passwordHash, ...toLinks(input) } });
      const created = toUserSummary((await findUser(tx, id))!);
      await recordAudit(tx, auth, { action: 'user.create', entity: 'user', entityId: id, after: created });
      return created;
    });
  } catch (error) {
    rethrowDuplicate(error);
  }
}

export async function updateUser(auth: AuthContext, id: number, input: z.output<typeof updateUserSchema>) {
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const user = await getManagedUser(tx, auth, id);
      await assertCanAssign(tx, auth, input);
      const adminRole = user.roles.find(({ role }) => role.code === ROLES.ADMIN);
      if (adminRole && !input.roleIds.includes(adminRole.roleId)) {
        if (id === auth.userId) throw badRequest('Bạn không thể tự bỏ quyền Admin của mình');
        await assertKeepsAdmin(tx, user);
      }
      const { fullName, phone, email } = input;
      await tx.userRole.deleteMany({ where: { userId: id } });
      await tx.branchMember.deleteMany({ where: { userId: id } });
      await tx.user.update({ where: { id }, data: { fullName, phone, email, ...toLinks(input) } });
      const after = toUserSummary((await findUser(tx, id))!);
      await recordAudit(tx, auth, {
        action: 'user.update',
        entity: 'user',
        entityId: id,
        before: toUserSummary(user),
        after,
      });
      return after;
    });
    await signalAccessChanged([id]);
    return updated;
  } catch (error) {
    rethrowDuplicate(error);
  }
}

export async function updateUserStatus(auth: AuthContext, id: number, status: 'ACTIVE' | 'LOCKED') {
  if (id === auth.userId) throw badRequest('Bạn không thể tự khóa tài khoản của mình');
  await prisma.$transaction(async (tx) => {
    const user = await getManagedUser(tx, auth, id);
    if (status === 'LOCKED') {
      await assertKeepsAdmin(tx, user);
      await tx.session.deleteMany({ where: { userId: id } });
    }
    await tx.user.update({ where: { id }, data: { status } });
    await recordAudit(tx, auth, {
      action: status === 'LOCKED' ? 'user.lock' : 'user.unlock',
      entity: 'user',
      entityId: id,
      before: { status: user.status },
      after: { status },
    });
  });
  if (status === 'LOCKED') await signalAccessChanged([id]);
}

export async function resetPassword(auth: AuthContext, id: number, password: string) {
  const passwordHash = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    await getManagedUser(tx, auth, id);
    await tx.user.update({ where: { id }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: id, id: { not: auth.sessionId } } });
    await recordAudit(tx, auth, { action: 'user.reset_password', entity: 'user', entityId: id });
  });
  if (id !== auth.userId) await signalAccessChanged([id]);
}
