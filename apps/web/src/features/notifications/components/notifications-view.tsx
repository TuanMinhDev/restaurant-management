'use client';

import { Button, Paper, Text, UnstyledButton } from '@mantine/core';
import type { AppNotification } from '@restaurant/shared';
import { IconBell, IconChecks } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { formatDateTime } from '@/lib/format-date';
import { useMarkAllAsRead, useMarkAsRead, useNotifications } from '../hooks/use-notifications';
import classes from './notifications-view.module.css';

export function NotificationsView() {
  const router = useRouter();
  const query = useNotifications();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();
  const unreadCount = query.data?.unreadCount ?? 0;

  const open = ({ id, orderId, link, readAt }: AppNotification) => {
    if (!readAt) markAsRead.mutate(id);
    const target = link ?? (orderId ? ROUTES.order(orderId) : null);
    if (target) router.push(target);
  };

  return (
    <>
      <PageHeader
        title="Thông báo"
        description={unreadCount > 0 ? `Bạn có ${unreadCount} thông báo chưa đọc.` : 'Bạn đã đọc hết thông báo.'}
        actions={
          unreadCount > 0 && (
            <Button
              variant="light"
              leftSection={<IconChecks size={18} />}
              loading={markAllAsRead.isPending}
              onClick={() => markAllAsRead.mutate()}
            >
              Đánh dấu đã đọc hết
            </Button>
          )
        }
      />
      <QueryState query={query}>
        {({ items }) =>
          items.length === 0 ? (
            <EmptyState title="Chưa có thông báo" description="Tin về đơn hàng và ưu đãi của bạn sẽ hiện ở đây." />
          ) : (
            <Paper className={classes.list}>
              {items.map((notification) => (
                <UnstyledButton
                  key={notification.id}
                  className={classes.item}
                  data-unread={!notification.readAt || undefined}
                  onClick={() => open(notification)}
                >
                  <span className={classes.icon}>
                    <IconBell size={20} stroke={1.8} />
                  </span>
                  <span className={classes.body}>
                    <Text component="span" fw={700} display="block">
                      {notification.title}
                    </Text>
                    <Text component="span" size="sm" display="block">
                      {notification.body}
                    </Text>
                    <Text component="span" size="xs" c="dimmed" display="block" mt={4}>
                      {formatDateTime(notification.createdAt)}
                    </Text>
                  </span>
                  {!notification.readAt && <span className={classes.dot} aria-label="Chưa đọc" />}
                </UnstyledButton>
              ))}
            </Paper>
          )
        }
      </QueryState>
    </>
  );
}
