import { Alert, Group, NumberInput, Text } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
  DEFAULT_ORDERS_PER_STAFF_HOUR,
  FORECAST_WEEKS,
  type StaffingShift,
  addDays,
  getWeekStart,
} from '@restaurant/shared';
import { useState } from 'react';
import type { Column } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { SummaryTable } from '@/components/ui/summary-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { WeekNavigator } from '@/features/workforce/components/week-navigator';
import { formatWeekday } from '@/lib/format-date';
import { useStaffing } from '../hooks/use-insights';
import { StaffingLevelBadge } from './insight-badges';

const DAYS_PER_WEEK = 7;
const DEBOUNCE_MS = 400;

const columns: Column<StaffingShift>[] = [
  {
    header: 'Ca',
    render: ({ date, name, startTime, endTime }) => (
      <TwoLineText title={`${formatWeekday(date)}, ${name}`} description={`${startTime} - ${endTime}`} />
    ),
  },
  { header: 'Số đơn dự kiến', align: 'right', render: ({ expectedOrders }) => expectedOrders },
  {
    header: 'Giờ đông nhất',
    render: ({ peakHour, peakOrders }) => `${peakHour}, khoảng ${String(peakOrders).replace('.', ',')} đơn`,
  },
  { header: 'Nên có', align: 'right', render: ({ suggested }) => `${suggested} người` },
  { header: 'Đã xếp', align: 'right', render: ({ assigned }) => `${assigned} người` },
  { header: 'Nhận xét', render: ({ level }) => <StaffingLevelBadge status={level} /> },
];

export function StaffingPanel({ branchId }: { branchId: number }) {
  const [weekStart, setWeekStart] = useState(() => addDays(getWeekStart(), DAYS_PER_WEEK));
  const [capacity, setCapacity] = useState(DEFAULT_ORDERS_PER_STAFF_HOUR);
  const [ordersPerStaffHour] = useDebouncedValue(capacity, DEBOUNCE_MS);
  const query = useStaffing({ branchId, weekStart, ordersPerStaffHour });
  return (
    <>
      <Group mb="md" align="flex-end">
        <WeekNavigator weekStart={weekStart} onChange={setWeekStart} />
        <NumberInput
          label="Một người phục vụ được"
          suffix=" đơn mỗi giờ"
          min={1}
          max={100}
          w={200}
          value={capacity}
          onChange={(value) => setCapacity(Number(value) || DEFAULT_ORDERS_PER_STAFF_HOUR)}
        />
      </Group>
      <QueryState query={query}>
        {({ hasSchedule, weeksOfData, shifts }) => (
          <>
            {!hasSchedule && (
              <Alert mb="md">Tuần này chưa có lịch. Bảng dưới tính theo mẫu ca để bạn xếp người cho đủ.</Alert>
            )}
            <Section title="Số người nên xếp">
              <SummaryTable
                rows={shifts}
                columns={columns}
                emptyText="Chi nhánh chưa có ca hoặc mẫu ca"
                minWidth={760}
              />
            </Section>
            <Text size="sm" c="dimmed" mt="md">
              Tính theo số đơn từng giờ của {Math.min(weeksOfData, FORECAST_WEEKS)} tuần gần nhất, lấy giờ đông nhất
              trong ca.
            </Text>
          </>
        )}
      </QueryState>
    </>
  );
}
