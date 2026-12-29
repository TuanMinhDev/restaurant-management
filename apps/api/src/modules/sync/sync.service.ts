import { PERMISSIONS, SIGNALS, type SyncState } from '@restaurant/shared';
import { prisma } from '../../config/database';
import { type AuthContext, can } from '../../lib/auth-context';
import { runDueReminders } from '../reminders/reminder.job';
import { getScope } from './signal.service';

function getScopes({ userId, hasAllBranches, branchIds, ...auth }: AuthContext) {
  const seesOrders = can(auth, PERMISSIONS.ORDER_VIEW) || can(auth, PERMISSIONS.KITCHEN_VIEW);
  return {
    scopes: [
      ...[SIGNALS.INBOX, SIGNALS.ACCESS, SIGNALS.CUSTOMER_ORDERS].map((signal) => getScope(signal, userId)),
      ...(seesOrders ? branchIds.map((id) => getScope(SIGNALS.BRANCH_ORDERS, id)) : []),
    ],
    seesAllOrders: seesOrders && hasAllBranches,
  };
}

export async function getSyncState(auth?: AuthContext): Promise<SyncState> {
  const { scopes, seesAllOrders } = auth ? getScopes(auth) : { scopes: [], seesAllOrders: false };
  const signals = await prisma.changeSignal.findMany({
    where: {
      OR: [
        { scope: { in: [SIGNALS.MENU, ...scopes] } },
        ...(seesAllOrders ? [{ scope: { startsWith: `${SIGNALS.BRANCH_ORDERS}:` } }] : []),
      ],
    },
  });
  if (auth && (auth.hasAllBranches || auth.branchIds.length)) await runDueReminders();
  return {
    userId: auth?.userId ?? null,
    versions: Object.fromEntries(signals.map(({ scope, version }) => [scope, version])),
  };
}
