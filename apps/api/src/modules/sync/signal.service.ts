import { SIGNALS } from '@restaurant/shared';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import { Prisma } from '../../generated/prisma/client';
import { retryOnLockConflict } from '../../lib/retry-transaction';

export const getScope = (signal: string, id: number) => `${signal}:${id}`;

async function sendSignals(scopes: string[]) {
  if (scopes.length === 0) return;
  const rows = [...new Set(scopes)].sort().map((scope) => Prisma.sql`(${scope}, 1)`);
  try {
    await retryOnLockConflict(
      () => prisma.$executeRaw`
        INSERT INTO change_signals (scope, version) VALUES ${Prisma.join(rows)}
        ON DUPLICATE KEY UPDATE version = version + 1`,
    );
  } catch (error) {
    logger.error({ err: error }, 'Không báo được thay đổi');
  }
}

export const signalMenuChanged = () => sendSignals([SIGNALS.MENU]);

export const signalNotifications = (userIds: number[]) => sendSignals(userIds.map((id) => getScope(SIGNALS.INBOX, id)));

export const signalAccessChanged = (userIds: number[]) =>
  sendSignals(userIds.map((id) => getScope(SIGNALS.ACCESS, id)));

export const signalOrderChanged = (branchId: number, customerId: number | null, recipients: number[]) =>
  sendSignals([
    getScope(SIGNALS.BRANCH_ORDERS, branchId),
    ...(customerId ? [getScope(SIGNALS.CUSTOMER_ORDERS, customerId)] : []),
    ...recipients.map((id) => getScope(SIGNALS.INBOX, id)),
  ]);
