'use client';

import { ActionIcon, Box, Button, Group, Indicator, Popover, ScrollArea, Text, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { AppNotification } from '@restaurant/shared';
import { IconBell } from '@tabler/icons-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDateTime } from '@/lib/format-date';
import { useMarkAllAsRead, useMarkAsRead, useNotifications } from '../hooks/use-notifications';
import classes from './notification-menu.module.css';

const MAX_BADGE_COUNT = 99;

interface NotificationMenuProps {
  getOrderUrl: (orderId: number) => string;
  allUrl?: string;
}

export function NotificationMenu({ getOrderUrl, allUrl }: NotificationMenuProps) {
  const router = useRouter();
  const [isOpen, { toggle, close }] = useDisclosure();
  const { data } = useNotifications();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();
  const unreadCount = data?.unreadCount ?? 0;

  const openNotification = ({ id, orderId, link, readAt }: AppNotification) => {
    if (!readAt) markAsRead.mutate(id);
    const target = link ?? (orderId ? getOrderUrl(orderId) : null);
    if (target) router.push(target);
    close();
  };

  return (
    <Popover opened={isOpen} onDismiss={close} position="bottom-end" width={340} shadow="md">
      <Popover.Target>
        <Indicator
          label={Math.min(unreadCount, MAX_BADGE_COUNT)}
          size={18}
          color="red.8"
          disabled={unreadCount === 0}
          offset={4}
        >
          <ActionIcon
            variant="subtle"
            color="dark"
            size="lg"
            onClick={toggle}
            aria-label={`Thông báo, ${unreadCount} chưa đọc`}
          >
            <IconBell size={20} />
          </ActionIcon>
        </Indicator>
      </Popover.Target>
      <Popover.Dropdown p={0}>
        <Group justify="space-between" px="md" py="sm">
          <Text fw={600}>Thông báo</Text>
          {unreadCount > 0 && (
            <Button size="compact-sm" variant="subtle" onClick={() => markAllAsRead.mutate()}>
              Đọc hết
            </Button>
          )}
        </Group>
        <ScrollArea.Autosize mah={420}>
          {data?.items.length ? (
            data.items.map((notification) => (
              <UnstyledButton
                key={notification.id}
                className={classes.item}
                data-unread={!notification.readAt || undefined}
                onClick={() => openNotification(notification)}
              >
                <Box>
                  <Text size="sm" fw={600}>
                    {notification.title}
                  </Text>
                  <Text size="sm">{notification.body}</Text>
                  <Text size="xs" c="dimmed">
                    {formatDateTime(notification.createdAt)}
                  </Text>
                </Box>
              </UnstyledButton>
            ))
          ) : (
            <EmptyState title="Chưa có thông báo" />
          )}
        </ScrollArea.Autosize>
        {allUrl && (
          <Button component={Link} href={allUrl} variant="subtle" fullWidth radius={0} onClick={close}>
            Xem tất cả thông báo
          </Button>
        )}
      </Popover.Dropdown>
    </Popover>
  );
}
