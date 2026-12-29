import { type OrderChangedPayload, REALTIME_EVENTS } from '@restaurant/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { io } from 'socket.io-client';
import { authKeys } from '@/features/auth/api/auth.keys';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { branchKeys } from '@/features/branches/api/branch.keys';
import { INVENTORY_KEYS } from '@/features/inventory/api/inventory.keys';
import { kitchenKeys } from '@/features/kitchen/api/kitchen.keys';
import { menuKeys } from '@/features/menu/api/menu.keys';
import { notificationKeys } from '@/features/notifications/api/notification.keys';
import { orderKeys } from '@/features/orders/api/order.keys';
import { ORDER_LINKED_KEYS, SERVICE_KEYS } from '@/features/service/api/service.keys';
import { WORKFORCE_KEYS } from '@/features/workforce/api/workforce.keys';

const STAFF_KEYS = [...WORKFORCE_KEYS, ...INVENTORY_KEYS, ...SERVICE_KEYS];
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL;

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: user, isSuccess } = useCurrentUser();
  const userId = user?.id;

  useEffect(() => {
    if (!isSuccess) return;
    const socket = io(SOCKET_URL, { withCredentials: true });
    let hasConnected = false;
    const invalidate = (...keys: (readonly unknown[])[]) =>
      keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));

    socket.on('connect', () => {
      if (hasConnected) {
        invalidate(orderKeys.all, kitchenKeys.all, menuKeys.all, notificationKeys.all, ...STAFF_KEYS);
      }
      hasConnected = true;
    });
    socket.on('disconnect', (reason) => {
      if (reason !== 'io server disconnect') return;
      invalidate(authKeys.all);
      socket.connect();
    });
    socket.on(REALTIME_EVENTS.ORDER_CHANGED, ({ orderId }: OrderChangedPayload) =>
      invalidate(orderKeys.lists(), orderKeys.detail(orderId), kitchenKeys.all, ...ORDER_LINKED_KEYS),
    );
    socket.on(REALTIME_EVENTS.MENU_CHANGED, () => invalidate(menuKeys.all, branchKeys.all));
    socket.on(REALTIME_EVENTS.NOTIFICATION_CREATED, () => invalidate(notificationKeys.all, ...STAFF_KEYS));
    return () => {
      socket.disconnect();
    };
  }, [isSuccess, userId, queryClient]);

  return children;
}
