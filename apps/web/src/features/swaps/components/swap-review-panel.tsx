import type { ReviewInput, ShiftSwap } from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { PendingFilter } from '@/components/ui/pending-filter';
import { ReviewActions } from '@/components/ui/review-actions';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { FilterBar } from '@/components/ui/filter-bar';
import { swapApi } from '../api/swap.api';
import { useSwaps } from '../hooks/use-swaps';
import { swapColumns } from './swap-columns';

export function SwapReviewPanel() {
  const { selectedId } = useWorkBranch();
  const { params, filters, updateFilters, setPage } = useListParams({ scope: 'managed' as const, isPending: true });
  const query = useSwaps({ ...params, branchId: selectedId ?? undefined });
  const review = useWorkforceMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: number }) => swapApi.review(id, input),
    successMessage: 'Đã xử lý yêu cầu',
  });
  const columns: Column<ShiftSwap>[] = [
    ...swapColumns,
    {
      header: '',
      align: 'right',
      render: ({ id, status }) =>
        status === 'PENDING_MANAGER' && (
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
        emptyText="Không có yêu cầu đổi ca"
        minWidth={960}
        onPageChange={setPage}
      />
    </>
  );
}
