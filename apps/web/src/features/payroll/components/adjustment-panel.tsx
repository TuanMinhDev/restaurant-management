import { Button, Group } from '@mantine/core';
import {
  PERMISSIONS,
  type PayrollAdjustment,
  REVIEW_STATUS_LABELS,
  type ReviewInput,
  type ReviewStatus,
} from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { ReviewActions } from '@/components/ui/review-actions';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { FilterBar } from '@/components/ui/filter-bar';
import { payrollApi } from '../api/payroll.api';
import { useAdjustments, useSalaries } from '../hooks/use-payroll';
import { adjustmentColumns } from './adjustment-columns';
import { AdjustmentFormModal } from './adjustment-form-modal';

export function AdjustmentPanel({ branchId }: { branchId: number }) {
  const { data: user } = useCurrentUser();
  const { requiredBranch } = useWorkBranch();
  const { data: salaries = [] } = useSalaries(branchId);
  const canReview = useCanReview(PERMISSIONS.PAYROLL_MANAGE);
  const [isCreating, setIsCreating] = useState(false);
  const { params, filters, updateFilters, setPage } = useListParams<{ status?: ReviewStatus }>({ status: 'PENDING' });
  const query = useAdjustments({ ...params, scope: 'managed', branchId });
  const review = useWorkforceMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: number }) => payrollApi.reviewAdjustment(id, input),
    successMessage: 'Đã xử lý khoản cộng trừ',
  });
  const cancel = useWorkforceMutation({ mutationFn: payrollApi.cancelAdjustment, successMessage: 'Đã hủy' });
  const columns: Column<PayrollAdjustment>[] = [
    {
      header: 'Nhân viên',
      render: ({ employee, createdBy }) => (
        <TwoLineText
          title={employee.name}
          description={createdBy.id === employee.id ? 'Nhân viên tự gửi' : `${createdBy.name} lập`}
        />
      ),
    },
    ...adjustmentColumns,
    {
      header: '',
      align: 'right',
      render: ({ id, status, employee, createdBy }) =>
        status === 'PENDING' && (
          <Group gap="xs" justify="flex-end" wrap="nowrap">
            {createdBy.id === user?.id && (
              <Button size="xs" variant="subtle" color="red" onClick={() => cancel.mutate(id)}>
                Hủy
              </Button>
            )}
            {canReview(employee.id) && canReview(createdBy.id) && (
              <ReviewActions isSubmitting={review.isPending} onReview={(input) => review.mutate({ id, ...input })} />
            )}
          </Group>
        ),
    },
  ];
  return (
    <>
      <FilterBar>
        <WorkBranchSelect />
        <FilterSelect
          label="Mọi trạng thái"
          labels={REVIEW_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
        <AddButton ml="auto" onClick={() => setIsCreating(true)}>
          Thêm khoản
        </AddButton>
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Không có khoản cộng trừ"
        minWidth={920}
        onPageChange={setPage}
      />
      {isCreating && requiredBranch && (
        <AdjustmentFormModal
          branches={[requiredBranch]}
          employees={salaries.map(({ employee }) => employee).filter(({ id }) => id !== user?.id)}
          onClose={() => setIsCreating(false)}
        />
      )}
    </>
  );
}
