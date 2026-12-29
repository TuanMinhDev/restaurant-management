import { Button, Group } from '@mantine/core';
import { addDays, getWeekStart } from '@restaurant/shared';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { WeekNavigator } from '@/features/workforce/components/week-navigator';
import { useScheduleBoard } from '../hooks/use-schedule';
import { CreateScheduleModal } from './create-schedule-modal';
import { ScheduleBoard } from './schedule-board';

const DAYS_PER_WEEK = 7;

export function SchedulePanel({ branchId }: { branchId: number }) {
  const [weekStart, setWeekStart] = useState(() => addDays(getWeekStart(), DAYS_PER_WEEK));
  const [isCreating, setIsCreating] = useState(false);
  const query = useScheduleBoard({ branchId, weekStart });
  const isPast = weekStart < getWeekStart();
  return (
    <>
      <Group mb="md">
        <WeekNavigator weekStart={weekStart} onChange={setWeekStart} />
      </Group>
      <QueryState query={query}>
        {({ schedule, ...board }) =>
          schedule ? (
            <ScheduleBoard key={schedule.id} schedule={schedule} {...board} />
          ) : (
            <EmptyState
              title="Tuần này chưa có lịch"
              description={isPast ? undefined : 'Tạo lịch từ mẫu ca, từ tuần trước, hoặc tự thêm từng ca.'}
              action={!isPast && <Button onClick={() => setIsCreating(true)}>Tạo lịch tuần</Button>}
            />
          )
        }
      </QueryState>
      {isCreating && (
        <CreateScheduleModal branchId={branchId} weekStart={weekStart} onClose={() => setIsCreating(false)} />
      )}
    </>
  );
}
