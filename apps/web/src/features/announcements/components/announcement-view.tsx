'use client';

import { Button, Group, Pagination, Stack } from '@mantine/core';
import { type Announcement, PERMISSIONS } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useListParams } from '@/hooks/use-list-params';
import { useAnnouncements } from '../hooks/use-announcements';
import { AnnouncementCard } from './announcement-card';
import { AnnouncementFormModal } from './announcement-form-modal';
import { AnnouncementReadersModal } from './announcement-readers-modal';

export function AnnouncementView() {
  const canManage = usePermissions().can(PERMISSIONS.ANNOUNCEMENT_MANAGE);
  const { data: user } = useCurrentUser();
  const { requiredBranch } = useWorkBranch();
  const { params, setPage } = useListParams({});
  const query = useAnnouncements(params);
  const [isCreating, setIsCreating] = useState(false);
  const [viewing, setViewing] = useState<Announcement | null>(null);
  return (
    <>
      <PageHeader
        title="Thông báo nội bộ"
        actions={
          canManage && (
            <Button leftSection={<IconPlus size={16} />} disabled={!requiredBranch} onClick={() => setIsCreating(true)}>
              Đăng thông báo
            </Button>
          )
        }
      />
      <QueryState query={query}>
        {({ items, total, page, pageSize }) =>
          items.length === 0 ? (
            <EmptyState title="Chưa có thông báo nội bộ" />
          ) : (
            <Stack maw={760}>
              {items.map((announcement) => (
                <AnnouncementCard
                  key={announcement.id}
                  announcement={announcement}
                  canManage={canManage && (announcement.branch !== null || Boolean(user?.hasAllBranches))}
                  onShowReaders={() => setViewing(announcement)}
                />
              ))}
              {total > pageSize && (
                <Group justify="center">
                  <Pagination total={Math.ceil(total / pageSize)} value={page} onChange={setPage} />
                </Group>
              )}
            </Stack>
          )
        }
      </QueryState>
      {isCreating && <AnnouncementFormModal onClose={() => setIsCreating(false)} />}
      {viewing && <AnnouncementReadersModal announcement={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
