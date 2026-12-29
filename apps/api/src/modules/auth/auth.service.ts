import {
  type CurrentUser,
  ROLES,
  type changePasswordSchema,
  type loginSchema,
  type registerSchema,
  type updateProfileSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { conflict, forbidden, invalidField, unauthorized } from '../../lib/app-error';
import type { AuthContext } from '../../lib/auth-context';
import { hashPassword, verifyPassword } from '../../lib/password';
import { isUniqueViolation } from '../../lib/prisma-error';
import { recordAudit } from '../audit/audit.service';
import { findPasswordHash, findProfile, findUserByPhone } from './auth.repository';

export async function login({ phone, password }: z.output<typeof loginSchema>) {
  const user = await findUserByPhone(phone);
  if (!(await verifyPassword(user?.passwordHash, password)) || !user) {
    throw unauthorized('Số điện thoại hoặc mật khẩu không đúng');
  }
  if (user.status !== 'ACTIVE') throw forbidden('Tài khoản đã bị khóa, hãy liên hệ quản lý');
  return user.id;
}

export async function register({ fullName, phone, password }: z.output<typeof registerSchema>) {
  const passwordHash = await hashPassword(password);
  try {
    const user = await prisma.user.create({
      data: { fullName, phone, passwordHash, roles: { create: { role: { connect: { code: ROLES.CUSTOMER } } } } },
    });
    return user.id;
  } catch (error) {
    if (isUniqueViolation(error)) throw invalidField('phone', 'Số điện thoại đã được đăng ký');
    throw error;
  }
}

export async function getCurrentUser(auth: AuthContext): Promise<CurrentUser> {
  const { branches, ...profile } = await findProfile(auth.userId);
  return {
    ...profile,
    roles: auth.roles,
    permissions: [...auth.permissions],
    hasAllBranches: auth.hasAllBranches,
    branches: branches.map(({ branch }) => branch),
  };
}

export async function updateProfile(auth: AuthContext, input: z.output<typeof updateProfileSchema>) {
  try {
    await prisma.user.update({ where: { id: auth.userId }, data: input });
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict('Email đã được sử dụng');
    throw error;
  }
}

export async function changePassword(auth: AuthContext, input: z.output<typeof changePasswordSchema>) {
  const { passwordHash } = await findPasswordHash(auth.userId);
  if (!(await verifyPassword(passwordHash, input.currentPassword))) {
    throw invalidField('currentPassword', 'Mật khẩu hiện tại không đúng');
  }
  const newHash = await hashPassword(input.newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: auth.userId }, data: { passwordHash: newHash } });
    await tx.session.deleteMany({ where: { userId: auth.userId, id: { not: auth.sessionId } } });
    await recordAudit(tx, auth, { action: 'auth.change_password', entity: 'user', entityId: auth.userId });
  });
}
