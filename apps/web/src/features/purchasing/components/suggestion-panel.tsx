import { Group, Paper, Text } from '@mantine/core';
import {
  PERMISSIONS,
  type PurchaseSuggestion,
  RESTOCK_COVER_DAYS,
  USAGE_WINDOW_DAYS,
  formatQuantity,
} from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useSuggestions } from '../hooks/use-purchasing';
import { ItemPriceModal } from './item-price-modal';
import { RequestFormModal } from './request-form-modal';

const columns: Column<PurchaseSuggestion>[] = [
  {
    header: 'Mặt hàng',
    render: ({ item, supplier }) => <TwoLineText title={item.name} description={supplier?.name} />,
  },
  { header: 'Khả dụng', align: 'right', render: ({ item, available }) => formatQuantity(available, item.unit) },
  { header: 'Đang về', align: 'right', render: ({ item, incoming }) => formatQuantity(incoming, item.unit) },
  { header: 'Tối thiểu', align: 'right', render: ({ item, minQuantity }) => formatQuantity(minQuantity, item.unit) },
  {
    header: 'Dùng mỗi ngày',
    align: 'right',
    render: ({ item, dailyUsage, daysLeft }) => (
      <TwoLineText
        title={formatQuantity(dailyUsage, item.unit)}
        description={daysLeft !== null && `Còn khoảng ${formatQuantity(daysLeft)} ngày`}
      />
    ),
  },
  {
    header: 'Nên mua',
    align: 'right',
    render: ({ item, suggestedQuantity }) => (
      <Text size="sm" fw={600}>
        {formatQuantity(suggestedQuantity, item.unit)}
      </Text>
    ),
  },
];

export function SuggestionPanel({ warehouseId }: { warehouseId: number }) {
  const canManage = usePermissions().can(PERMISSIONS.PURCHASE_MANAGE);
  const query = useSuggestions(warehouseId);
  const [viewing, setViewing] = useState<PurchaseSuggestion | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const suggestions = query.data ?? [];
  return (
    <>
      <Group mb="md" justify="space-between">
        <Text size="sm" c="dimmed" maw={560}>
          Tính từ mức tiêu hao {USAGE_WINDOW_DAYS} ngày gần nhất, định mức và hàng đang về, đủ dùng {RESTOCK_COVER_DAYS}{' '}
          ngày.
        </Text>
        {canManage && suggestions.length > 0 && (
          <AddButton onClick={() => setIsCreating(true)}>Lập đề xuất từ gợi ý</AddButton>
        )}
      </Group>
      <Paper>
        <QueryState query={query}>
          {(rows) => (
            <DataRows
              rows={rows}
              columns={columns}
              getRowId={({ item }) => item.id}
              emptyText="Kho đang đủ hàng, chưa cần mua thêm"
              minWidth={860}
              onRowClick={setViewing}
            />
          )}
        </QueryState>
      </Paper>
      {viewing && <ItemPriceModal item={viewing.item} onClose={() => setViewing(null)} />}
      {isCreating && (
        <RequestFormModal warehouseId={warehouseId} suggestions={suggestions} onClose={() => setIsCreating(false)} />
      )}
    </>
  );
}
