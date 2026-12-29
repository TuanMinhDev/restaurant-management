import { Text } from '@mantine/core';
import {
  STOCK_MOVEMENT_LABELS,
  type StockTransaction,
  type StockTransactionQuery,
  addDays,
  formatCurrency,
  formatQuantity,
  getStoreDate,
} from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { DateRangeInput } from '@/components/ui/date-range-input';
import { FilterSelect } from '@/components/ui/filter-select';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { useStockTransactions } from '../hooks/use-inventory';
import { ItemSelect } from './item-select';

const DEFAULT_DAYS = 7;

const columns: Column<StockTransaction>[] = [
  {
    header: 'Mặt hàng',
    render: ({ item, createdAt }) => <TwoLineText title={item.name} description={formatDateTime(createdAt)} />,
  },
  {
    header: 'Loại',
    render: ({ movement, note }) => <TwoLineText title={STOCK_MOVEMENT_LABELS[movement]} description={note} />,
  },
  {
    header: 'Số lượng',
    align: 'right',
    render: ({ quantity, item }) => (
      <Text size="sm" fw={600} c={quantity < 0 ? 'red.7' : 'leaf.7'}>
        {quantity > 0 && '+'}
        {formatQuantity(quantity, item.unit)}
      </Text>
    ),
  },
  { header: 'Giá trị', align: 'right', render: ({ value }) => formatCurrency(value) },
  { header: 'Tồn sau', align: 'right', render: ({ balanceAfter }) => formatQuantity(balanceAfter) },
  { header: 'Chứng từ', render: ({ reference }) => reference },
  { header: 'Người làm', render: ({ actor }) => actor },
];

type TransactionFilters = Pick<StockTransactionQuery, 'itemId' | 'movement'> & { from: string; to: string };

export function TransactionPanel({ warehouseId }: { warehouseId: number }) {
  const today = getStoreDate();
  const { params, filters, updateFilters, setPage } = useListParams<TransactionFilters>({
    from: addDays(today, -DEFAULT_DAYS),
    to: today,
  });
  const query = useStockTransactions({ ...params, warehouseId });
  return (
    <>
      <FilterBar>
        <ItemSelect
          aria-label="Mặt hàng"
          placeholder="Mọi mặt hàng"
          clearable
          value={filters.itemId ? String(filters.itemId) : null}
          onChange={(value) => updateFilters({ itemId: value ? Number(value) : undefined })}
        />
        <FilterSelect
          label="Mọi loại"
          labels={STOCK_MOVEMENT_LABELS}
          value={filters.movement}
          onChange={(movement) => updateFilters({ movement })}
        />
        <DateRangeInput from={filters.from} to={filters.to} onChange={updateFilters} />
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có biến động trong khoảng này"
        minWidth={900}
        onPageChange={setPage}
      />
    </>
  );
}
