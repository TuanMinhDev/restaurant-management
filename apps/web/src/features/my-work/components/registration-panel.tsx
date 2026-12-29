import { Group, Paper, Stack, Switch, Text } from '@mantine/core';
import { addDays, getStoreDate, getWeekDates, getWeekStart } from '@restaurant/shared';
import { useState } from 'react';
import { QueryState } from '@/components/ui/query-state';
import { WeekNavigator } from '@/features/workforce/components/week-navigator';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatDateTime, formatWeekday } from '@/lib/format-date';
import { myWorkApi } from '../api/my-work.api';
import { useMyWeek } from '../hooks/use-my-week';
import { OpenShiftRow } from './open-shift-row';

const DAYS_PER_WEEK = 7;

export function RegistrationPanel() {
  const [weekStart, setWeekStart] = useState(() => addDays(getWeekStart(), DAYS_PER_WEEK));
  const query = useMyWeek(weekStart);
  const today = getStoreDate();
  const setUnavailability = useWorkforceMutation({
    mutationFn: ({ date, isUnavailable }: { date: string; isUnavailable: boolean }) =>
      myWorkApi.setUnavailability(date, isUnavailable),
  });
  return (
    <>
      <Group mb="md">
        <WeekNavigator weekStart={weekStart} onChange={setWeekStart} />
      </Group>
      <QueryState query={query}>
        {({ openShifts, unavailableDates }) => (
          <Stack maw={760}>
            <Text size="sm" c={openShifts.length ? undefined : 'dimmed'}>
              {openShifts[0]
                ? `Đăng ký trước ${formatDateTime(openShifts[0].registrationDeadline)}`
                : 'Tuần này chưa mở đăng ký ca. Bạn vẫn có thể báo trước ngày bận.'}
            </Text>
            {getWeekDates(weekStart).map((date) => (
              <Paper key={date} p="md">
                <Stack gap="sm">
                  <Group justify="space-between">
                    <Text fw={600}>{formatWeekday(date)}</Text>
                    <Switch
                      label="Tôi bận ngày này"
                      labelPosition="left"
                      checked={unavailableDates.includes(date)}
                      disabled={date < today || setUnavailability.isPending}
                      onChange={(event) =>
                        setUnavailability.mutate({ date, isUnavailable: event.currentTarget.checked })
                      }
                    />
                  </Group>
                  {openShifts
                    .filter((shift) => shift.date === date)
                    .map((shift) => (
                      <OpenShiftRow key={shift.id} shift={shift} />
                    ))}
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </QueryState>
    </>
  );
}
