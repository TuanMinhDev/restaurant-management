import { createHash, randomBytes } from 'node:crypto';
import { type PermissionCode, ROLES } from '@restaurant/shared';
import { prisma } from '../../config/database';
import type { AuthContext } from '../../lib/auth-context';

const MINUTE_MS = 60 * 1000;

export const ACCESS_TOKEN_TTL_MS = 15 * MINUTE_MS;
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * MINUTE_MS;
const REUSE_GRACE_MS = 30 * 1000;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

const createToken = () => randomBytes(32).toString('base64url');
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

function issueTokens() {
  const tokens: TokenPair = { accessToken: createToken(), refreshToken: createToken() };
  const now = Date.now();
  return {
    tokens,
    data: {
      tokenHash: hashToken(tokens.accessToken),
      accessExpiresAt: new Date(now + ACCESS_TOKEN_TTL_MS),
      refreshTokenHash: hashToken(tokens.refreshToken),
      expiresAt: new Date(now + REFRESH_TOKEN_TTL_MS),
    },
  };
}

export async function createSession(userId: number, ipAddress: string | null, userAgent: string | null) {
  const { tokens, data } = issueTokens();
  await prisma.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await prisma.session.create({ data: { ...data, userId, ipAddress, userAgent: userAgent?.slice(0, 255) } });
  return tokens;
}

export async function rotateSession(refreshToken: string): Promise<TokenPair | 'ALREADY_ROTATED' | null> {
  const refreshTokenHash = hashToken(refreshToken);
  const { tokens, data } = issueTokens();
  const now = new Date();
  const { count } = await prisma.session.updateMany({
    where: { refreshTokenHash, expiresAt: { gt: now }, user: { status: 'ACTIVE' } },
    data: { ...data, previousRefreshHash: refreshTokenHash, refreshedAt: now },
  });
  if (count === 1) return tokens;

  const reused = await prisma.session.findFirst({ where: { previousRefreshHash: refreshTokenHash } });
  if (!reused?.refreshedAt) return null;
  if (now.getTime() - reused.refreshedAt.getTime() <= REUSE_GRACE_MS) return 'ALREADY_ROTATED';
  await deleteSession(reused.id);
  return null;
}

interface SessionRow {
  sessionId: number;
  accessExpiresAt: Date | null;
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
    SELECT s.id AS sessionId, s.access_expires_at AS accessExpiresAt, u.id AS userId, u.full_name AS fullName, u.status,
      (SELECT JSON_ARRAYAGG(r.code) FROM user_roles ur JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = u.id) AS roles,
      (SELECT JSON_ARRAYAGG(ub.branch_id) FROM branch_members ub WHERE ub.user_id = u.id) AS branchIds,
      (SELECT JSON_ARRAYAGG(p.code) FROM user_roles ur JOIN role_permissions rp ON rp.role_id = ur.role_id
        JOIN permissions p ON p.id = rp.permission_id WHERE ur.user_id = u.id) AS permissions
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashToken(token)}`;
  if (!session?.accessExpiresAt || session.accessExpiresAt < new Date() || session.status !== 'ACTIVE') return null;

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

export const deleteSessionByRefreshToken = (refreshToken: string) =>
  prisma.session.deleteMany({ where: { refreshTokenHash: hashToken(refreshToken) } });
