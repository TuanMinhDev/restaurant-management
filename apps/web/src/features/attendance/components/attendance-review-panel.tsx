import { Group } from '@mantine/core';
import type { AttendanceRequest, ReviewInput } from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { PendingFilter } from '@/components/ui/pending-filter';
import { ReviewActions } from '@/components/ui/review-actions';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { attendanceApi } from '../api/attendance.api';
import { useAttendanceRequests } from '../hooks/use-attendance';
import { attendanceRequestColumns } from './attendance-request-columns';

export function AttendanceReviewPanel({ branchId }: { branchId: number }) {
  const { params, filters, updateFilters, setPage } = useListParams({ scope: 'managed' as const, isPending: true });
  const query = useAttendanceRequests({ ...params, branchId });
  const review = useWorkforceMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: number }) => attendanceApi.reviewRequest(id, input),
    successMessage: 'Đã xử lý yêu cầu',
  });
  const columns: Column<AttendanceRequest>[] = [
    {
      header: 'Nhân viên',
      render: ({ employee, createdAt, ipAddress }) => (
        <TwoLineText
          title={employee.name}
          description={`Gửi ${formatDateTime(createdAt)}${ipAddress ? `, IP ${ipAddress}` : ''}`}
        />
      ),
    },
    ...attendanceRequestColumns,
    {
      header: '',
      align: 'right',
      render: ({ id, status }) =>
        status === 'PENDING' && (
          <ReviewActions isSubmitting={review.isPending} onReview={(input) => review.mutate({ id, ...input })} />
        ),
    },
  ];
  return (
    <>
      <Group mb="md">
        <PendingFilter isPending={filters.isPending} onChange={(isPending) => updateFilters({ isPending })} />
      </Group>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có yêu cầu chấm công"
        minWidth={1040}
        onPageChange={setPage}
      />
    </>
  );
}
