import { Alert, Button, Group, Paper, Stack } from '@mantine/core';
import { type MyShift, getShiftRange, getWeekStart } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { SwapFormModal } from '@/features/swaps/components/swap-form-modal';
import { ShiftLabel } from '@/features/workforce/components/shift-label';
import { WeekNavigator } from '@/features/workforce/components/week-navigator';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useNow } from '@/hooks/use-now';
import { myWorkApi } from '../api/my-work.api';
import { useMyWeek } from '../hooks/use-my-week';

const CLOCK_INTERVAL_MS = 60_000;

const getStart = ({ date, startTime, endTime }: MyShift) => getShiftRange(date, startTime, endTime).startsAt.getTime();

export function MySchedulePanel() {
  const [weekStart, setWeekStart] = useState(() => getWeekStart());
  const [swapping, setSwapping] = useState<MyShift | null>(null);
  const now = useNow(CLOCK_INTERVAL_MS);
  const query = useMyWeek(weekStart);
  const acknowledge = useWorkforceMutation({
    mutationFn: () => myWorkApi.acknowledge(weekStart),
    successMessage: 'Đã xác nhận lịch',
  });
  const columns: Column<MyShift>[] = [
    { header: 'Ca', render: (shift) => <ShiftLabel shift={shift} /> },
    { header: 'Chi nhánh', render: ({ branch }) => branch.name },
    {
      header: '',
      align: 'right',
      render: (shift) =>
        getStart(shift) > now && (
          <Button size="xs" variant="default" onClick={() => setSwapping(shift)}>
            Xin đổi ca
          </Button>
        ),
    },
  ];
  return (
    <>
      <Group mb="md">
        <WeekNavigator weekStart={weekStart} onChange={setWeekStart} />
      </Group>
      <QueryState query={query}>
        {({ shifts }) => (
          <Stack>
            {shifts.some(({ isAcknowledged }) => !isAcknowledged) && (
              <Alert>
                <Group justify="space-between">
                  Lịch mới hoặc vừa thay đổi. Bấm xác nhận để quản lý biết bạn đã xem.
                  <Button size="xs" loading={acknowledge.isPending} onClick={() => acknowledge.mutate()}>
                    Đã xem lịch
                  </Button>
                </Group>
              </Alert>
            )}
            <Paper>
              <DataRows
                rows={shifts}
                columns={columns}
                getRowId={({ assignmentId }) => assignmentId}
                emptyText="Tuần này bạn chưa có ca nào được công bố"
                minWidth={480}
              />
            </Paper>
          </Stack>
        )}
      </QueryState>
      {swapping && <SwapFormModal shift={swapping} onClose={() => setSwapping(null)} />}
    </>
  );
}
