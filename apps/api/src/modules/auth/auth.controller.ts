import { changePasswordSchema, loginSchema, registerSchema, updateProfileSchema } from '@restaurant/shared';
import type { CookieOptions, Request, Response } from 'express';
import { isProduction } from '../../config/env';
import { prisma } from '../../config/database';
import { defineHandler } from '../../lib/define-handler';
import { recordAudit } from '../audit/audit.service';
import * as authService from './auth.service';
import { SESSION_COOKIE, SESSION_TTL_MS, createSession, deleteSession } from './session.service';

const cookieOptions: CookieOptions = { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/' };

async function startSession(req: Request, res: Response, userId: number) {
  const ipAddress = req.ip ?? null;
  const token = await createSession(userId, ipAddress, req.get('user-agent') ?? null);
  await recordAudit(prisma, { userId, ipAddress }, { action: 'auth.login', entity: 'user', entityId: userId });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_TTL_MS });
}

export const login = defineHandler({ body: loginSchema }, async ({ body, req, res }) => {
  await startSession(req, res, await authService.login(body));
});

export const register = defineHandler({ body: registerSchema }, async ({ body, req, res }) => {
  await startSession(req, res, await authService.register(body));
});

export const logout = defineHandler({}, async ({ req, res }) => {
  if (req.auth) {
    await deleteSession(req.auth.sessionId);
    await recordAudit(prisma, req.auth, { action: 'auth.logout', entity: 'user', entityId: req.auth.userId });
  }
  res.clearCookie(SESSION_COOKIE, cookieOptions);
});

export const getMe = defineHandler({}, ({ req }) => (req.auth ? authService.getCurrentUser(req.auth) : null));

export const updateProfile = defineHandler({ body: updateProfileSchema }, ({ auth, body }) =>
  authService.updateProfile(auth, body),
);

export const changePassword = defineHandler({ body: changePasswordSchema }, ({ auth, body }) =>
  authService.changePassword(auth, body),
);
