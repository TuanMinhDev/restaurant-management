import { createHash, randomBytes } from 'node:crypto';
import { type PermissionCode, ROLES } from '@restaurant/shared';
import { prisma } from '../../config/database';
import type { AuthContext } from '../../lib/auth-context';

export const SESSION_COOKIE = 'restaurant_session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createSession(userId: number, ipAddress: string | null, userAgent: string | null) {
  const token = randomBytes(32).toString('base64url');
  await prisma.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      ipAddress,
      userAgent: userAgent?.slice(0, 255),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  return token;
}

interface SessionRow {
  sessionId: number;
  expiresAt: Date;
  userId: number;
  fullName: string;
  status: string;
  roles: string | string[] | null;
  branchIds: string | number[] | null;
  permissions: string | PermissionCode[] | null;
}

const parseList = <Item>(value: string | Item[] | null): Item[] =>
  (typeof value === 'string' ? (JSON.parse(value) as Item[]) : value) ?? [];

export async function resolveSession(token: string, ipAddress: string | null): Promise<AuthContext | null> {
  const [session] = await prisma.$queryRaw<SessionRow[]>`
    SELECT s.id AS sessionId, s.expires_at AS expiresAt, u.id AS userId, u.full_name AS fullName, u.status,
      (SELECT JSON_ARRAYAGG(r.code) FROM user_roles ur JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = u.id) AS roles,
      (SELECT JSON_ARRAYAGG(ub.branch_id) FROM branch_members ub WHERE ub.user_id = u.id) AS branchIds,
      (SELECT JSON_ARRAYAGG(p.code) FROM user_roles ur JOIN role_permissions rp ON rp.role_id = ur.role_id
        JOIN permissions p ON p.id = rp.permission_id WHERE ur.user_id = u.id) AS permissions
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashToken(token)}`;
  if (!session || session.expiresAt < new Date() || session.status !== 'ACTIVE') return null;

  const roles = parseList(session.roles);
  return {
    userId: Number(session.userId),
    sessionId: Number(session.sessionId),
    fullName: session.fullName,
    roles,
    permissions: new Set(parseList(session.permissions)),
    hasAllBranches: roles.includes(ROLES.ADMIN),
    branchIds: parseList(session.branchIds).map(Number),
    ipAddress,
  };
}

export const deleteSession = (sessionId: number) => prisma.session.deleteMany({ where: { id: sessionId } });
