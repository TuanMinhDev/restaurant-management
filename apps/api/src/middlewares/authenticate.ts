import type { PermissionCode } from '@restaurant/shared';
import type { RequestHandler } from 'express';
import { forbidden, unauthorized } from '../lib/app-error';
import { can } from '../lib/auth-context';
import { normalizeIp } from '../lib/network';
import { readAccessToken } from '../modules/auth/auth-cookies';
import { resolveSession } from '../modules/auth/session.service';

export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = readAccessToken(req);
  if (token) {
    req.auth = (await resolveSession(token, req.ip ? normalizeIp(req.ip) : null)) ?? undefined;
  }
  next();
};

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.auth) throw unauthorized();
  next();
};

export function requirePermission(...permissions: PermissionCode[]): RequestHandler {
  return (req, _res, next) => {
    const auth = req.auth;
    if (!auth) throw unauthorized();
    if (!permissions.some((permission) => can(auth, permission))) throw forbidden();
    next();
  };
}
