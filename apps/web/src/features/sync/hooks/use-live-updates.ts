import { SIGNALS, type SyncState } from '@restaurant/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { authKeys } from '@/features/auth/api/auth.keys';
import { branchKeys } from '@/features/branches/api/branch.keys';
import { INVENTORY_KEYS } from '@/features/inventory/api/inventory.keys';
import { kitchenKeys } from '@/features/kitchen/api/kitchen.keys';
import { menuKeys } from '@/features/menu/api/menu.keys';
import { notificationKeys } from '@/features/notifications/api/notification.keys';
import { orderKeys } from '@/features/orders/api/order.keys';
import { ORDER_LINKED_KEYS, SERVICE_KEYS } from '@/features/service/api/service.keys';
import { WORKFORCE_KEYS } from '@/features/workforce/api/workforce.keys';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { syncApi } from '../api/sync.api';
import { syncKeys } from '../api/sync.keys';

const USER_REFRESH_MS = 5_000;
const GUEST_REFRESH_MS = 60_000;

const ORDER_KEYS = [orderKeys.all, kitchenKeys.all, ...ORDER_LINKED_KEYS];

const LINKED_KEYS: Record<string, readonly (readonly unknown[])[]> = {
  [SIGNALS.MENU]: [menuKeys.all, branchKeys.all],
  [SIGNALS.INBOX]: [notificationKeys.all, ...WORKFORCE_KEYS, ...INVENTORY_KEYS, ...SERVICE_KEYS],
  [SIGNALS.ACCESS]: [authKeys.all],
  [SIGNALS.BRANCH_ORDERS]: ORDER_KEYS,
  [SIGNALS.CUSTOMER_ORDERS]: ORDER_KEYS,
};

function getChangedSignals(previous: SyncState, current: SyncState) {
  const changed = Object.keys(current.versions).filter((scope) => previous.versions[scope] !== current.versions[scope]);
  return new Set(changed.map((scope) => scope.split(':')[0]!));
}

export function useLiveUpdates() {
  const queryClient = useQueryClient();
  const { data: user, isSuccess } = useCurrentUser();
  const userId = user?.id ?? null;
  const previous = useRef<SyncState | null>(null);
  const { data: state } = useQuery({
    queryKey: [...syncKeys.all, userId],
    queryFn: syncApi.getState,
    enabled: isSuccess,
    staleTime: 0,
    refetchInterval: userId ? USER_REFRESH_MS : GUEST_REFRESH_MS,
  });

  useEffect(() => {
    if (!state) return;
    if (state.userId !== userId) {
      void queryClient.invalidateQueries({ queryKey: authKeys.all });
      return;
    }
    const last = previous.current;
    previous.current = state;
    if (last?.userId !== state.userId) return;
    getChangedSignals(last, state).forEach((signal) =>
      LINKED_KEYS[signal]?.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey })),
    );
  }, [state, userId, queryClient]);
}
