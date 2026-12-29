import { Badge, Button, Group, Paper } from '@mantine/core';
import { type KpiReviewSummary, formatCurrency, getStoreDate } from '@restaurant/shared';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataRows } from '@/components/ui/data-table';
import { MonthInput } from '@/components/ui/month-input';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { notifySuccess } from '@/lib/notify';
import { FilterBar } from '@/components/ui/filter-bar';
import { kpiApi } from '../api/kpi.api';
import { useKpiReviews } from '../hooks/use-kpi';
import { KpiScore, KpiStatusBadge } from './kpi-badges';
import { KpiReviewModal } from './kpi-review-modal';

const describeChange = ({ score, previousScore }: KpiReviewSummary) => {
  if (score === null || previousScore === null) return '-';
  const change = Math.round((score - previousScore) * 100) / 100;
  if (change === 0) return 'Không đổi';
  return change > 0 ? `Tăng ${change}` : `Giảm ${Math.abs(change)}`;
};

const columns: Column<KpiReviewSummary>[] = [
  {
    header: 'Nhân viên',
    render: ({ employee, positionName }) => <TwoLineText title={employee.name} description={positionName} />,
  },
  { header: 'Kết quả', render: ({ score, grade }) => <KpiScore score={score} grade={grade} /> },
  { header: 'So tháng trước', render: describeChange },
  { header: 'Thưởng KPI', align: 'right', render: ({ bonus }) => formatCurrency(bonus) },
  {
    header: 'Trạng thái',
    render: ({ status, appealStatus, acknowledgedAt }) => (
      <Group gap={6}>
        <KpiStatusBadge status={status} />
        {appealStatus === 'PENDING' && <Badge color="red">Có khiếu nại</Badge>}
        {acknowledgedAt && <Badge color="gray">Đã xem</Badge>}
      </Group>
    ),
  },
];

export function KpiReviewPanel({ branchId }: { branchId: number }) {
  const [month, setMonth] = useState(() => getStoreDate().slice(0, 7));
  const [selected, setSelected] = useState<KpiReviewSummary | null>(null);
  const period = { branchId, month };
  const query = useKpiReviews(period);
  const generate = useWorkforceMutation({
    mutationFn: () => kpiApi.generate(period),
    onSuccess: ({ created, updated, skipped }) =>
      notifySuccess(
        `Tạo mới ${created}, cập nhật ${updated} phiếu${skipped.length ? `. Chưa có mẫu KPI: ${skipped.join(', ')}` : ''}`,
      ),
  });
  const publish = useWorkforceMutation({
    mutationFn: () => kpiApi.publishAll(period),
    successMessage: 'Đã công bố KPI',
  });
  const lock = useWorkforceMutation({ mutationFn: () => kpiApi.lock(period), successMessage: 'Đã chốt KPI' });
  const reviews = query.data ?? [];
  const hasDraft = reviews.some(({ status }) => status === 'DRAFT');
  const hasPublished = reviews.some(({ status }) => status === 'PUBLISHED');
  const isLocked = reviews.length > 0 && !hasDraft && !hasPublished;
  const confirmLock = () =>
    openConfirmModal({
      title: 'Chốt KPI',
      message: `Chốt KPI tháng ${month}? Thưởng KPI sẽ được đưa vào bảng lương và không sửa điểm được nữa.`,
      confirmLabel: 'Chốt',
      onConfirm: () => lock.mutate(),
    });
  return (
    <>
      <FilterBar>
        <WorkBranchSelect />
        <MonthInput value={month} onChange={setMonth} />
        <Group gap="xs" ml={{ base: 0, sm: 'auto' }}>
          {!isLocked && (
            <Button variant="default" loading={generate.isPending} onClick={() => generate.mutate()}>
              {reviews.length ? 'Cập nhật số liệu' : 'Tạo phiếu KPI'}
            </Button>
          )}
          {hasDraft && (
            <Button loading={publish.isPending} onClick={() => publish.mutate()}>
              Công bố tất cả
            </Button>
          )}
          {!hasDraft && hasPublished && (
            <Button loading={lock.isPending} onClick={confirmLock}>
              Chốt KPI
            </Button>
          )}
        </Group>
      </FilterBar>
      <Paper>
        <QueryState query={query}>
          {(rows) => (
            <DataRows
              rows={rows}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Tháng này chưa có phiếu KPI"
              minWidth={820}
              onRowClick={setSelected}
            />
          )}
        </QueryState>
      </Paper>
      {selected && (
        <KpiReviewModal
          reviewId={selected.id}
          title={`KPI ${selected.employee.name}, tháng ${selected.month}`}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
