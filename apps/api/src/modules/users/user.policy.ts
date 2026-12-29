import { PERMISSIONS, ROLES } from '@restaurant/shared';
import type { DbClient } from '../../config/database';
import { badRequest, forbidden, invalidField } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, can } from '../../lib/auth-context';
import type { UserRecord } from './user.repository';

type RoleRecord = UserRecord['roles'][number]['role'];

const isAssignableBy = (auth: AuthContext, role: RoleRecord) => {
  const codes = role.permissions.map(({ permission }) => permission.code);
  return (
    role.code !== ROLES.ADMIN &&
    !codes.includes(PERMISSIONS.USER_MANAGE) &&
    !codes.includes(PERMISSIONS.ROLE_MANAGE) &&
    codes.every((code) => can(auth, code as typeof PERMISSIONS.USER_MANAGE))
  );
};

export function assertCanManageUser(auth: AuthContext, user: UserRecord) {
  if (auth.hasAllBranches) return;
  const inScope = user.branches.length > 0 && user.branches.every(({ branchId }) => auth.branchIds.includes(branchId));
  if (!inScope || !user.roles.every(({ role }) => isAssignableBy(auth, role))) {
    throw forbidden('Bạn không được quản lý tài khoản này');
  }
}

export async function assertCanAssign(
  db: DbClient,
  auth: AuthContext,
  { roleIds, branchIds }: { roleIds: number[]; branchIds: number[] },
) {
  const [roles, branchCount] = await Promise.all([
    db.role.findMany({
      where: { id: { in: roleIds } },
      include: { permissions: { include: { permission: { select: { code: true } } } } },
    }),
    db.branch.count({ where: { id: { in: branchIds } } }),
  ]);
  if (roles.length !== new Set(roleIds).size) throw invalidField('roleIds', 'Vai trò không tồn tại');
  if (branchCount !== new Set(branchIds).size) throw invalidField('branchIds', 'Chi nhánh không tồn tại');

  const needsBranch = roles.some(({ code }) => code !== ROLES.ADMIN && code !== ROLES.CUSTOMER);
  if (needsBranch && branchIds.length === 0) throw invalidField('branchIds', 'Chọn chi nhánh làm việc');
  if (auth.hasAllBranches) return;

  if (branchIds.length === 0) throw invalidField('branchIds', 'Chọn chi nhánh làm việc');
  branchIds.forEach((branchId) => assertBranchAccess(auth, branchId));
  if (!roles.every((role) => isAssignableBy(auth, role))) throw forbidden('Bạn không được gán vai trò này');
}

export async function assertKeepsAdmin(db: DbClient, user: UserRecord) {
  if (!user.roles.some(({ role }) => role.code === ROLES.ADMIN)) return;
  await db.$queryRaw`SELECT id FROM roles WHERE code = ${ROLES.ADMIN} FOR UPDATE`;
  const otherAdmins = await db.user.count({
    where: { id: { not: user.id }, status: 'ACTIVE', roles: { some: { role: { code: ROLES.ADMIN } } } },
  });
  if (otherAdmins === 0) throw badRequest('Hệ thống cần ít nhất một Admin đang hoạt động');
}
