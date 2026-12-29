import { Text } from '@mantine/core';
import type { LeaveRequest, ReviewInput } from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { PendingFilter } from '@/components/ui/pending-filter';
import { ReviewActions } from '@/components/ui/review-actions';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { notifySuccess } from '@/lib/notify';
import { FilterBar } from '@/components/ui/filter-bar';
import { leaveApi } from '../api/leave.api';
import { useLeaveRequests } from '../hooks/use-leave-requests';
import { leaveColumns } from './leave-columns';

export function LeaveReviewPanel() {
  const { selectedId } = useWorkBranch();
  const { params, filters, updateFilters, setPage } = useListParams({ scope: 'managed' as const, isPending: true });
  const query = useLeaveRequests({ ...params, branchId: selectedId ?? undefined });
  const review = useWorkforceMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: number }) => leaveApi.review(id, input),
    onSuccess: ({ removedShifts }) =>
      notifySuccess(removedShifts ? `Đã duyệt và rút khỏi ${removedShifts} ca, hãy xếp người thay` : 'Đã xử lý đơn'),
  });
  const columns: Column<LeaveRequest>[] = [
    { header: 'Nhân viên', render: ({ employee }) => employee.name },
    ...leaveColumns,
    {
      header: 'Ca bị ảnh hưởng',
      render: ({ affectedShifts }) =>
        affectedShifts > 0 ? (
          <Text size="sm" fw={600} c="turmeric.8">
            {affectedShifts} ca
          </Text>
        ) : (
          '-'
        ),
    },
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
      <FilterBar>
        <PendingFilter isPending={filters.isPending} onChange={(isPending) => updateFilters({ isPending })} />
        <WorkBranchSelect allowAll />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có đơn nghỉ"
        minWidth={820}
        onPageChange={setPage}
      />
    </>
  );
}
