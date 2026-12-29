import { Alert, Badge, Button, Group, Paper, Text } from '@mantine/core';
import { PERMISSIONS, type TimesheetEntry, formatMinutes, getStoreDate } from '@restaurant/shared';
import { IconFileSpreadsheet } from '@tabler/icons-react';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { ReasonModal } from '@/components/ui/reason-modal';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { formatDateTime } from '@/lib/format-date';
import { timesheetApi } from '../api/timesheet.api';
import { useTimesheet } from '../hooks/use-timesheets';
import { downloadTimesheet } from '../lib/download-timesheet';
import { MonthInput } from '@/components/ui/month-input';

const columns: Column<TimesheetEntry>[] = [
  { header: 'Nhân viên', render: ({ employee }) => employee.name },
  { header: 'Ca được xếp', align: 'right', render: ({ scheduledShifts }) => scheduledShifts },
  { header: 'Ca đủ công', align: 'right', render: ({ workedShifts }) => workedShifts },
  { header: 'Giờ công', align: 'right', render: ({ workedMinutes }) => formatMinutes(workedMinutes) },
  { header: 'Đi trễ', align: 'right', render: ({ lateCount }) => lateCount },
  { header: 'Về sớm', align: 'right', render: ({ earlyCount }) => earlyCount },
  {
    header: 'Thiếu công',
    align: 'right',
    render: ({ missingCount }) => (missingCount ? <Badge color="red">{missingCount}</Badge> : 0),
  },
  { header: 'Ngày nghỉ phép', align: 'right', render: ({ leaveDays }) => leaveDays },
];

export function TimesheetPanel({ branchId }: { branchId: number }) {
  const canLock = usePermissions().can(PERMISSIONS.TIMESHEET_LOCK);
  const currentMonth = getStoreDate().slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const query = useTimesheet({ branchId, month });
  const lock = useWorkforceMutation({
    mutationFn: () => timesheetApi.lock({ branchId, month }),
    successMessage: 'Đã chốt bảng công',
  });
  const unlock = useWorkforceMutation({
    mutationFn: (reason: string) => timesheetApi.unlock({ branchId, month, reason }),
    successMessage: 'Đã mở lại bảng công',
    onSuccess: () => setIsUnlocking(false),
  });
  const exportFile = useApiMutation({ mutationFn: (entries: TimesheetEntry[]) => downloadTimesheet(month, entries) });
  const confirmLock = () =>
    openConfirmModal({
      title: 'Chốt bảng công',
      message: `Chốt tháng ${month}? Sau khi chốt, không ai sửa được ca và giờ công của tháng này.`,
      confirmLabel: 'Chốt',
      onConfirm: () => lock.mutate(),
    });

  return (
    <QueryState query={query}>
      {({ isLocked, lockedAt, lockedBy, pendingRequests, entries }) => (
        <>
          <Group justify="space-between" mb="md">
            <Group>
              <MonthInput value={month} onChange={setMonth} />
              {isLocked && lockedAt && (
                <Text size="sm">
                  Đã chốt {formatDateTime(lockedAt)}
                  {lockedBy && `, bởi ${lockedBy}`}
                </Text>
              )}
            </Group>
            <Group gap="xs">
              <Button
                variant="default"
                leftSection={<IconFileSpreadsheet size={16} />}
                disabled={entries.length === 0}
                onClick={() => exportFile.mutate(entries)}
                loading={exportFile.isPending}
              >
                Xuất Excel
              </Button>
              {canLock &&
                (isLocked ? (
                  <Button variant="default" onClick={() => setIsUnlocking(true)}>
                    Mở lại
                  </Button>
                ) : (
                  <Button disabled={month >= currentMonth} loading={lock.isPending} onClick={confirmLock}>
                    {month >= currentMonth ? 'Chốt khi hết tháng' : 'Chốt bảng công'}
                  </Button>
                ))}
            </Group>
          </Group>
          {pendingRequests > 0 && (
            <Alert color="turmeric" mb="md">
              Còn {pendingRequests} yêu cầu chấm công chưa duyệt. Xử lý hết ở tab Chờ duyệt rồi mới chốt được.
            </Alert>
          )}
          <Paper>
            <DataRows
              rows={entries}
              columns={columns}
              getRowId={({ employee }) => employee.id}
              emptyText="Tháng này chưa có ca nào"
              minWidth={820}
            />
          </Paper>
          {isUnlocking && (
            <ReasonModal
              title="Mở lại bảng công"
              submitLabel="Mở lại"
              isSubmitting={unlock.isPending}
              onSubmit={unlock.mutate}
              onClose={() => setIsUnlocking(false)}
            />
          )}
        </>
      )}
    </QueryState>
  );
}
