import { Group, SimpleGrid, Stack, Text } from '@mantine/core';
import {
  PERMISSIONS,
  type ReviewInput,
  type StocktakeDetail,
  formatCurrency,
  formatQuantity,
  roundQuantity,
} from '@restaurant/shared';
import { type Column, DataRows } from '@/components/ui/data-table';
import { DetailField } from '@/components/ui/detail-field';
import { ReviewActions } from '@/components/ui/review-actions';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryMutation } from '../hooks/use-inventory-mutation';
import { StocktakeStatusBadge } from './inventory-badges';
import { StocktakeCancelButton } from './stocktake-cancel-button';

type StocktakeLine = StocktakeDetail['items'][number];

const getVariance = ({ countedQuantity, systemQuantity }: StocktakeLine) =>
  countedQuantity === null || systemQuantity === null ? null : roundQuantity(countedQuantity - systemQuantity);

const formatOptional = (quantity: number | null) => (quantity === null ? '-' : formatQuantity(quantity));

const columns: Column<StocktakeLine>[] = [
  { header: 'Mặt hàng', render: ({ item, reason }) => <TwoLineText title={item.name} description={reason} /> },
  { header: 'Hệ thống', align: 'right', render: ({ systemQuantity }) => formatOptional(systemQuantity) },
  { header: 'Đếm được', align: 'right', render: ({ countedQuantity }) => formatOptional(countedQuantity) },
  {
    header: 'Chênh lệch',
    align: 'right',
    render: (line) => (
      <Text size="sm" fw={getVariance(line) ? 600 : 400} c={getVariance(line) ? 'red.7' : undefined}>
        {formatOptional(getVariance(line))}
      </Text>
    ),
  },
  {
    header: 'Giá trị lệch',
    align: 'right',
    render: (line) => formatCurrency(Math.round((getVariance(line) ?? 0) * (line.unitCost ?? 0))),
  },
];

interface StocktakeResultProps {
  stocktake: StocktakeDetail;
  onClose: () => void;
}

export function StocktakeResult({ stocktake, onClose }: StocktakeResultProps) {
  const canReview = useCanReview(PERMISSIONS.INVENTORY_APPROVE)(stocktake.assignee.id);
  const review = useInventoryMutation({
    mutationFn: (input: ReviewInput) => stockDocumentApi.reviewStocktake(stocktake.id, input),
    successMessage: 'Đã xử lý kiểm kê',
    onSuccess: onClose,
  });
  return (
    <Stack>
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          {stocktake.warehouse.name}, {stocktake.categoryName ?? 'toàn bộ kho'}
        </Text>
        <StocktakeStatusBadge status={stocktake.status} />
      </Group>
      <SimpleGrid cols={{ base: 2, sm: 4 }}>
        <DetailField label="Người đếm" value={stocktake.assignee.name} />
        <DetailField label="Người duyệt" value={stocktake.reviewedBy} />
        <DetailField
          label="Tổng giá trị lệch"
          value={stocktake.varianceValue === null ? 'Chưa có' : formatCurrency(stocktake.varianceValue)}
        />
        <DetailField label="Ghi chú" value={stocktake.reviewNote ?? stocktake.note} />
      </SimpleGrid>
      <DataRows
        rows={stocktake.items}
        columns={columns}
        getRowId={({ item }) => item.id}
        emptyText="Không có mặt hàng"
        minWidth={600}
      />
      {stocktake.status === 'SUBMITTED' && canReview && (
        <Group justify="flex-end" gap="xs">
          <StocktakeCancelButton stocktakeId={stocktake.id} onDone={onClose} />
          <ReviewActions
            rejectLabel="Đếm lại"
            isSubmitting={review.isPending}
            onReview={(input) => review.mutate(input)}
          />
        </Group>
      )}
    </Stack>
  );
}
