import { changePasswordSchema, loginSchema, registerSchema, updateProfileSchema } from '@restaurant/shared';
import type { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { defineHandler } from '../../lib/define-handler';
import { AppError, unauthorized } from '../../lib/app-error';
import { recordAudit } from '../audit/audit.service';
import { clearAuthCookies, readRefreshToken, setAuthCookies } from './auth-cookies';
import * as authService from './auth.service';
import { createSession, deleteSession, deleteSessionByRefreshToken, rotateSession } from './session.service';

async function startSession(req: Request, res: Response, userId: number) {
  const ipAddress = req.ip ?? null;
  const tokens = await createSession(userId, ipAddress, req.get('user-agent') ?? null);
  await recordAudit(prisma, { userId, ipAddress }, { action: 'auth.login', entity: 'user', entityId: userId });
  setAuthCookies(res, tokens);
}

export const login = defineHandler({ body: loginSchema }, async ({ body, req, res }) => {
  await startSession(req, res, await authService.login(body));
});

export const register = defineHandler({ body: registerSchema }, async ({ body, req, res }) => {
  await startSession(req, res, await authService.register(body));
});

export const refresh = defineHandler({}, async ({ req, res }) => {
  const refreshToken = readRefreshToken(req);
  const result = refreshToken ? await rotateSession(refreshToken) : null;
  if (!result) {
    clearAuthCookies(res);
    throw unauthorized('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại');
  }
  if (result !== 'ALREADY_ROTATED') setAuthCookies(res, result);
});

export const logout = defineHandler({}, async ({ req, res }) => {
  const refreshToken = readRefreshToken(req);
  if (refreshToken) await deleteSessionByRefreshToken(refreshToken);
  if (req.auth) {
    await deleteSession(req.auth.sessionId);
    await recordAudit(prisma, req.auth, { action: 'auth.logout', entity: 'user', entityId: req.auth.userId });
  }
  clearAuthCookies(res);
});

export const getMe = defineHandler({}, ({ req }) => {
  if (req.auth) return authService.getCurrentUser(req.auth);
  if (readRefreshToken(req)) throw new AppError(401, 'ACCESS_TOKEN_EXPIRED', 'Cần làm mới phiên đăng nhập');
  return null;
});

export const updateProfile = defineHandler({ body: updateProfileSchema }, ({ auth, body }) =>
  authService.updateProfile(auth, body),
);

export const changePassword = defineHandler({ body: changePasswordSchema }, ({ auth, body }) =>
  authService.changePassword(auth, body),
);
