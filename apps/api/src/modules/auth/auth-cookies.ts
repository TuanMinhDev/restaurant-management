import type { CookieOptions, Request, Response } from 'express';
import { isProduction } from '../../config/env';
import { REFRESH_TOKEN_TTL_MS, type TokenPair } from './session.service';

const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';

const accessOptions: CookieOptions = { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/' };
const refreshOptions: CookieOptions = { ...accessOptions, sameSite: 'strict', path: '/api/auth' };

function readCookie(req: Request, name: string) {
  const value: unknown = req.cookies[name];
  return typeof value === 'string' && value ? value : null;
}

export const readAccessToken = (req: Request) => readCookie(req, ACCESS_COOKIE);
export const readRefreshToken = (req: Request) => readCookie(req, REFRESH_COOKIE);

export function setAuthCookies(res: Response, { accessToken, refreshToken }: TokenPair) {
  res.cookie(ACCESS_COOKIE, accessToken, { ...accessOptions, maxAge: REFRESH_TOKEN_TTL_MS });
  res.cookie(REFRESH_COOKIE, refreshToken, { ...refreshOptions, maxAge: REFRESH_TOKEN_TTL_MS });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, accessOptions);
  res.clearCookie(REFRESH_COOKIE, refreshOptions);
}
