import { Button } from '@mantine/core';
import type { AttendanceRequest } from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { attendanceApi } from '../api/attendance.api';
import { useAttendanceRequests } from '../hooks/use-attendance';
import { attendanceRequestColumns } from './attendance-request-columns';

export function MyAttendanceRequests() {
  const { params, setPage } = useListParams({ scope: 'mine' as const });
  const query = useAttendanceRequests(params);
  const cancel = useWorkforceMutation({ mutationFn: attendanceApi.cancelRequest, successMessage: 'Đã hủy yêu cầu' });
  const columns: Column<AttendanceRequest>[] = [
    ...attendanceRequestColumns,
    {
      header: '',
      align: 'right',
      render: ({ id, status }) =>
        status === 'PENDING' && (
          <Button size="xs" variant="default" disabled={cancel.isPending} onClick={() => cancel.mutate(id)}>
            Hủy
          </Button>
        ),
    },
  ];
  return (
    <DataTable
      query={query}
      columns={columns}
      getRowId={({ id }) => id}
      emptyText="Chưa có yêu cầu sửa công"
      minWidth={780}
      onPageChange={setPage}
    />
  );
}
