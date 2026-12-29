'use client';

import { Button, Group } from '@mantine/core';
import {
  EXPENSE_CATEGORY_LABELS,
  type Expense,
  type ExpenseCategory,
  PAYMENT_METHOD_LABELS,
  PERMISSIONS,
  REVIEW_STATUS_LABELS,
  type ReviewInput,
  type ReviewStatus,
  formatCurrency,
} from '@restaurant/shared';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { ReviewActions } from '@/components/ui/review-actions';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { ReviewStatusBadge } from '@/features/workforce/components/status-badges';
import { useListParams } from '@/hooks/use-list-params';
import { formatDay } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { expenseApi } from '../api/expense.api';
import { useExpenses } from '../hooks/use-expenses';
import { ExpenseFormModal } from './expense-form-modal';

export function ExpenseView() {
  const { data: user } = useCurrentUser();
  const { can } = usePermissions();
  const canReview = useCanReview(PERMISSIONS.EXPENSE_APPROVE);
  const { requiredBranch, selectedId } = useWorkBranch();
  const { params, filters, updateFilters, setPage } = useListParams<{
    status?: ReviewStatus;
    category?: ExpenseCategory;
  }>({});
  const query = useExpenses({ ...params, branchId: selectedId ?? undefined });
  const [isCreating, setIsCreating] = useState(false);
  const review = useServiceMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: number }) => expenseApi.review(id, input),
    successMessage: 'Đã xử lý khoản chi',
  });
  const cancel = useServiceMutation({ mutationFn: expenseApi.cancel, successMessage: 'Đã hủy khoản chi' });
  const columns: Column<Expense>[] = [
    {
      header: 'Khoản chi',
      render: ({ category, description }) => (
        <TwoLineText title={EXPENSE_CATEGORY_LABELS[category]} description={description} />
      ),
    },
    {
      header: 'Ngày',
      render: ({ spentOn, createdBy }) => (
        <TwoLineText title={formatDay(spentOn)} description={`${createdBy.name} lập`} />
      ),
    },
    { header: 'Chi nhánh', render: ({ branch }) => branch.name },
    {
      header: 'Trả',
      render: ({ method, vendor, isFromCashSession }) => (
        <TwoLineText title={isFromCashSession ? 'Tiền trong ca' : PAYMENT_METHOD_LABELS[method]} description={vendor} />
      ),
    },
    { header: 'Số tiền', align: 'right', render: ({ amount }) => formatCurrency(amount) },
    {
      header: 'Trạng thái',
      render: ({ status, reviewNote }) => (
        <TwoLineText title={<ReviewStatusBadge status={status} />} description={reviewNote} />
      ),
    },
    {
      header: '',
      align: 'right',
      render: ({ id, status, createdBy, isFromCashSession }) =>
        status === 'PENDING' && (
          <Group gap="xs" justify="flex-end" wrap="nowrap">
            {createdBy.id === user?.id && !isFromCashSession && (
              <Button size="xs" variant="subtle" color="red" onClick={() => cancel.mutate(id)}>
                Hủy
              </Button>
            )}
            {canReview(createdBy.id) && (
              <ReviewActions isSubmitting={review.isPending} onReview={(input) => review.mutate({ id, ...input })} />
            )}
          </Group>
        ),
    },
  ];
  return (
    <>
      <PageHeader
        title="Chi phí"
        actions={
          can(PERMISSIONS.EXPENSE_MANAGE) &&
          requiredBranch && <AddButton onClick={() => setIsCreating(true)}>Thêm khoản chi</AddButton>
        }
      />
      <FilterBar>
        <WorkBranchSelect allowAll />
        <FilterSelect
          label="Mọi nhóm"
          labels={EXPENSE_CATEGORY_LABELS}
          value={filters.category}
          onChange={(category) => updateFilters({ category })}
        />
        <FilterSelect
          label="Mọi trạng thái"
          labels={REVIEW_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có khoản chi"
        minWidth={1040}
        onPageChange={setPage}
      />
      {isCreating && requiredBranch && (
        <ExpenseFormModal branch={requiredBranch} onClose={() => setIsCreating(false)} />
      )}
    </>
  );
}
