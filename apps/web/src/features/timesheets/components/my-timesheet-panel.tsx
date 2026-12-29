import { Badge, Button, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { type MyTimesheet, type TimesheetTotals, formatMinutes, getStoreDate } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { CorrectionModal } from '@/features/attendance/components/correction-modal';
import { MyAttendanceRequests } from '@/features/attendance/components/my-attendance-requests';
import { AttendanceBadges, WorkedTime, formatClock } from '@/features/workforce/components/attendance-badges';
import { ShiftLabel } from '@/features/workforce/components/shift-label';
import { useMyTimesheet } from '../hooks/use-timesheets';
import { MonthInput } from '@/components/ui/month-input';

type TimesheetDay = MyTimesheet['days'][number];

const getStats = (totals: TimesheetTotals) => [
  { label: 'Giờ công', value: formatMinutes(totals.workedMinutes) },
  { label: 'Ca đủ công', value: `${totals.workedShifts}/${totals.scheduledShifts}` },
  { label: 'Trễ, về sớm', value: totals.lateCount + totals.earlyCount },
  { label: 'Thiếu công', value: totals.missingCount },
];

export function MyTimesheetPanel() {
  const [month, setMonth] = useState(() => getStoreDate().slice(0, 7));
  const [correcting, setCorrecting] = useState<TimesheetDay | null>(null);
  const query = useMyTimesheet(month);
  const columns: Column<TimesheetDay>[] = [
    { header: 'Ca', render: ({ shift }) => <ShiftLabel shift={shift} /> },
    { header: 'Vào', render: ({ attendance }) => formatClock(attendance?.checkInAt) },
    { header: 'Ra', render: ({ attendance }) => formatClock(attendance?.checkOutAt) },
    { header: 'Giờ công', render: ({ attendance }) => <WorkedTime attendance={attendance} /> },
    {
      header: 'Tình trạng',
      render: ({ attendance, isEnded }) => <AttendanceBadges attendance={attendance} isEnded={isEnded} />,
    },
    {
      header: '',
      align: 'right',
      render: (day) =>
        day.isEnded &&
        !day.isLocked && (
          <Button size="xs" variant="default" onClick={() => setCorrecting(day)}>
            Xin sửa
          </Button>
        ),
    },
  ];
  return (
    <Stack>
      <Group>
        <MonthInput value={month} onChange={setMonth} />
      </Group>
      <QueryState query={query}>
        {({ branches, days }) => (
          <Stack>
            {branches.map(({ branch, isLocked, totals }) => (
              <Paper key={branch.id} p="md">
                <Group mb="sm" gap="xs">
                  <Text fw={600}>{branch.name}</Text>
                  {isLocked && <Badge color="gray">Đã chốt</Badge>}
                </Group>
                <SimpleGrid cols={{ base: 2, sm: 4 }}>
                  {getStats(totals).map(({ label, value }) => (
                    <Stack key={label} gap={0}>
                      <Text size="xs" c="dimmed">
                        {label}
                      </Text>
                      <Text fz={20} fw={700}>
                        {value}
                      </Text>
                    </Stack>
                  ))}
                </SimpleGrid>
              </Paper>
            ))}
            <Paper>
              <DataRows
                rows={days}
                columns={columns}
                getRowId={({ shift }) => shift.assignmentId}
                emptyText="Tháng này bạn chưa có ca nào"
              />
            </Paper>
          </Stack>
        )}
      </QueryState>
      <Title order={2} fz={16} mt="md">
        Yêu cầu sửa công
      </Title>
      <MyAttendanceRequests />
      {correcting && <CorrectionModal {...correcting} onClose={() => setCorrecting(null)} />}
    </Stack>
  );
}
