import { Badge, Group, Modal, Stack, Title } from '@mantine/core';
import { type ItemReference, type SupplierPrice, type SupplierPriceChange, formatCurrency } from '@restaurant/shared';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { formatDateTime } from '@/lib/format-date';
import { useItemPrices } from '../hooks/use-purchasing';

type RankedPrice = SupplierPrice & { isCheapest: boolean };

const getCurrentColumns = (unit: string): Column<RankedPrice>[] => [
  {
    header: 'Nhà cung cấp',
    render: ({ supplier, isCheapest }) => (
      <Group gap="xs">
        {supplier.name}
        {isCheapest && <Badge>Rẻ nhất</Badge>}
      </Group>
    ),
  },
  { header: 'Báo giá', align: 'right', render: ({ price, unitName }) => `${formatCurrency(price)}/${unitName}` },
  { header: `Quy về ${unit}`, align: 'right', render: ({ unitCost }) => formatCurrency(unitCost) },
];

const historyColumns: Column<SupplierPriceChange>[] = [
  { header: 'Thời điểm', render: ({ createdAt }) => formatDateTime(createdAt) },
  { header: 'Nhà cung cấp', render: ({ supplierName }) => supplierName },
  { header: 'Giá', align: 'right', render: ({ price, unitName }) => `${formatCurrency(price)}/${unitName}` },
  { header: 'Nguồn', render: ({ reference }) => reference ?? 'Cập nhật báo giá' },
];

interface ItemPriceModalProps {
  item: ItemReference;
  onClose: () => void;
}

export function ItemPriceModal({ item, onClose }: ItemPriceModalProps) {
  const query = useItemPrices(item.id);
  return (
    <Modal opened onClose={onClose} title={`So sánh giá ${item.name}`} size="lg">
      <QueryState query={query}>
        {({ current, history }) => (
          <Stack>
            <DataRows
              rows={current.map((price, index) => ({ ...price, isCheapest: index === 0 && current.length > 1 }))}
              columns={getCurrentColumns(item.unit)}
              getRowId={({ supplier }) => supplier.id}
              emptyText="Chưa nhà cung cấp nào báo giá mặt hàng này"
              minWidth={460}
            />
            <Title order={3} fz={15}>
              Lịch sử giá
            </Title>
            <DataRows
              rows={history}
              columns={historyColumns}
              getRowId={({ id }) => id}
              emptyText="Chưa có thay đổi giá"
              minWidth={460}
            />
          </Stack>
        )}
      </QueryState>
    </Modal>
  );
}
