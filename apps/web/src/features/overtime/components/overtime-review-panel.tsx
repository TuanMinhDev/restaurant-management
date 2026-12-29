import { type OvertimeRequest, PERMISSIONS, type ReviewInput } from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { PendingFilter } from '@/components/ui/pending-filter';
import { ReviewActions } from '@/components/ui/review-actions';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { FilterBar } from '@/components/ui/filter-bar';
import { overtimeApi } from '../api/overtime.api';
import { useOvertime } from '../hooks/use-overtime';
import { overtimeColumns } from './overtime-columns';

export function OvertimeReviewPanel() {
  const { selectedId } = useWorkBranch();
  const canReview = useCanReview(PERMISSIONS.ATTENDANCE_MANAGE);
  const { params, filters, updateFilters, setPage } = useListParams({ scope: 'managed' as const, isPending: true });
  const query = useOvertime({ ...params, branchId: selectedId ?? undefined });
  const review = useWorkforceMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: number }) => overtimeApi.review(id, input),
    successMessage: 'Đã xử lý giờ làm thêm',
  });
  const columns: Column<OvertimeRequest>[] = [
    { header: 'Nhân viên', render: ({ employee }) => employee.name },
    ...overtimeColumns,
    {
      header: '',
      align: 'right',
      render: ({ id, status, employee }) =>
        status === 'PENDING' &&
        canReview(employee.id) && (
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
        emptyText="Không có yêu cầu làm thêm"
        minWidth={820}
        onPageChange={setPage}
      />
    </>
  );
}
