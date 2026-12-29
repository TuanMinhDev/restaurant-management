import { Group, Modal, Stack, Text } from '@mantine/core';
import type { Announcement } from '@restaurant/shared';
import { QueryState } from '@/components/ui/query-state';
import { formatDateTime } from '@/lib/format-date';
import { useAnnouncementReaders } from '../hooks/use-announcements';

interface AnnouncementReadersModalProps {
  announcement: Announcement;
  onClose: () => void;
}

export function AnnouncementReadersModal({ announcement, onClose }: AnnouncementReadersModalProps) {
  const query = useAnnouncementReaders(announcement.id);
  return (
    <Modal opened onClose={onClose} title={announcement.title}>
      <QueryState query={query}>
        {({ read, unread }) => (
          <Stack>
            <Stack gap={4}>
              <Text size="sm" fw={600}>
                Chưa đọc ({unread.length})
              </Text>
              <Text size="sm">{unread.map(({ name }) => name).join(', ') || 'Mọi người đã đọc'}</Text>
            </Stack>
            <Stack gap={4}>
              <Text size="sm" fw={600}>
                Đã đọc ({read.length})
              </Text>
              {read.map(({ id, name, readAt }) => (
                <Group key={id} justify="space-between">
                  <Text size="sm">{name}</Text>
                  <Text size="xs" c="dimmed">
                    {formatDateTime(readAt)}
                  </Text>
                </Group>
              ))}
            </Stack>
          </Stack>
        )}
      </QueryState>
    </Modal>
  );
}
