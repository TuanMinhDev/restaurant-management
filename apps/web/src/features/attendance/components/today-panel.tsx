import { Stack } from '@mantine/core';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { useTodayShifts } from '../hooks/use-attendance';
import { TodayShiftCard } from './today-shift-card';

export function TodayPanel() {
  const query = useTodayShifts();
  return (
    <QueryState query={query}>
      {(items) =>
        items.length === 0 ? (
          <EmptyState title="Hôm nay bạn không có ca" description="Xem các ca sắp tới ở tab Lịch của tôi." />
        ) : (
          <Stack maw={640}>
            {items.map((item) => (
              <TodayShiftCard key={item.shift.assignmentId} item={item} />
            ))}
          </Stack>
        )
      }
    </QueryState>
  );
}
