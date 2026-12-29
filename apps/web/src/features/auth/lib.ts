import type { CurrentUser } from '@restaurant/shared';
import { ROUTES } from '@/config/routes';

export const isStaff = (user: CurrentUser) => user.permissions.length > 0 || user.branches.length > 0;

export function getSafeRedirect(target: string | null, user: CurrentUser) {
  if (target && /^\/(?![/\\])/.test(target)) return target;
  return isStaff(user) ? ROUTES.dashboard : ROUTES.home;
}

export const getLoginUrl = (target: string) => `${ROUTES.login}?next=${encodeURIComponent(target)}`;
