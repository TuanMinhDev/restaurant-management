import { Group, SimpleGrid, TextInput } from '@mantine/core';
import { PERMISSIONS, getBusinessDate } from '@restaurant/shared';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { useDailyChecklists } from '../hooks/use-checklists';
import { DailyChecklistCard } from './daily-checklist-card';

export function DailyChecklistPanel({ branchId }: { branchId: number }) {
  const { data: user } = useCurrentUser();
  const canManage = usePermissions().can(PERMISSIONS.CHECKLIST_MANAGE);
  const today = getBusinessDate();
  const [date, setDate] = useState(today);
  const query = useDailyChecklists({ branchId, date });
  return (
    <>
      <Group mb="md">
        <TextInput
          type="date"
          aria-label="Ngày"
          max={today}
          value={date}
          onChange={(event) => event.currentTarget.value && setDate(event.currentTarget.value)}
        />
      </Group>
      <QueryState query={query}>
        {(checklists) =>
          checklists.length === 0 ? (
            <EmptyState title={date === today ? 'Chưa có checklist' : 'Ngày này không có checklist nào được làm'} />
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2 }} style={{ alignItems: 'start' }}>
              {checklists.map((checklist) => (
                <DailyChecklistCard
                  key={checklist.id}
                  checklist={checklist}
                  isEditable={date === today}
                  canUncheck={(userId) => canManage || userId === user?.id}
                />
              ))}
            </SimpleGrid>
          )
        }
      </QueryState>
    </>
  );
}
