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

export async function register({ fullName, phone, email, password }: z.output<typeof registerSchema>) {
  const passwordHash = await hashPassword(password);
  try {
    const user = await prisma.user.create({
      data: {
        fullName,
        phone,
        email,
        passwordHash,
        roles: { create: { role: { connect: { code: ROLES.CUSTOMER } } } },
      },
    });
    return user.id;
  } catch (error) {
    if (isUniqueViolation(error)) {
      const phoneOwner = await findUserByPhone(phone);
      throw phoneOwner
        ? invalidField('phone', 'Số điện thoại đã được đăng ký')
        : invalidField('email', 'Email đã được đăng ký');
    }
    throw error;
  }
}

export async function getCurrentUser(auth: AuthContext): Promise<CurrentUser> {
  const { branches, customerProfile, ...profile } = await findProfile(auth.userId);
  return {
    ...profile,
    gender: customerProfile?.gender ?? null,
    birthday: customerProfile?.birthday ?? null,
    roles: auth.roles,
    permissions: [...auth.permissions],
    hasAllBranches: auth.hasAllBranches,
    branches: branches.map(({ branch }) => branch),
  };
}

const BIRTHDAY_LOCKED = 'Ngày sinh chỉ đặt được một lần, hãy nhờ cửa hàng sửa giúp';

export async function updateProfile(
  auth: AuthContext,
  { fullName, email, gender, birthday }: z.output<typeof updateProfileSchema>,
) {
  const userId = auth.userId;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { fullName, email } });
      const profile = await tx.customerProfile.findUnique({ where: { userId } });
      if (profile?.birthday && birthday && birthday !== profile.birthday)
        throw invalidField('birthday', BIRTHDAY_LOCKED);
      const details = { gender, birthday: profile?.birthday ?? birthday };
      await tx.customerProfile.upsert({ where: { userId }, create: { userId, ...details }, update: details });
    });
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
