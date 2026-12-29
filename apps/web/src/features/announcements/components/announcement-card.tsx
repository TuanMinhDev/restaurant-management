import { ActionIcon, Badge, Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { Announcement } from '@restaurant/shared';
import { IconCheck, IconTrash } from '@tabler/icons-react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatDateTime } from '@/lib/format-date';
import { announcementApi } from '../api/announcement.api';

interface AnnouncementCardProps {
  announcement: Announcement;
  canManage: boolean;
  onShowReaders: () => void;
}

export function AnnouncementCard({ announcement, canManage, onShowReaders }: AnnouncementCardProps) {
  const { id, title, body, branch, author, isPinned, isRead, readCount, createdAt } = announcement;
  const confirmRead = useWorkforceMutation({ mutationFn: () => announcementApi.confirmRead(id) });
  const remove = useWorkforceMutation({
    mutationFn: () => announcementApi.remove(id),
    successMessage: 'Đã xóa thông báo',
  });
  return (
    <Paper p="lg">
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Stack gap={2}>
            <Group gap="xs">
              <Title order={2} fz={17}>
                {title}
              </Title>
              {isPinned && <Badge color="turmeric">Đã ghim</Badge>}
            </Group>
            <Text size="xs" c="dimmed">
              {author}, {formatDateTime(createdAt)}, {branch?.name ?? 'Tất cả chi nhánh'}
            </Text>
          </Stack>
          {canManage && (
            <ActionIcon
              variant="subtle"
              color="red"
              aria-label={`Xóa ${title}`}
              onClick={() =>
                openConfirmModal({
                  title: 'Xóa thông báo',
                  message: `Xóa "${title}" khỏi danh sách của mọi người?`,
                  confirmLabel: 'Xóa',
                  isDanger: true,
                  onConfirm: () => remove.mutate(),
                })
              }
            >
              <IconTrash size={16} />
            </ActionIcon>
          )}
        </Group>
        <Text size="sm" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {body}
        </Text>
        <Group gap="xs">
          {isRead ? (
            <Badge leftSection={<IconCheck size={12} />}>Đã đọc</Badge>
          ) : (
            <Button size="xs" loading={confirmRead.isPending} onClick={() => confirmRead.mutate()}>
              Tôi đã đọc
            </Button>
          )}
          {canManage && (
            <Button size="xs" variant="subtle" onClick={onShowReaders}>
              {readCount} người đã đọc
            </Button>
          )}
        </Group>
      </Stack>
    </Paper>
  );
}
