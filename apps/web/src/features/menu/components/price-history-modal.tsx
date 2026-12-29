import { Modal } from '@mantine/core';
import { type PriceChange, type Product, formatCurrency } from '@restaurant/shared';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { formatDateTime } from '@/lib/format-date';
import { usePriceHistory } from '../hooks/use-menu';

const formatPrice = (price: number | null) => (price === null ? 'Theo giá chung' : formatCurrency(price));

const columns: Column<PriceChange>[] = [
  { header: 'Thời gian', render: ({ createdAt }) => formatDateTime(createdAt) },
  { header: 'Áp dụng', render: ({ branchName }) => branchName ?? 'Giá chung' },
  { header: 'Giá cũ', align: 'right', render: ({ oldPrice }) => formatPrice(oldPrice) },
  { header: 'Giá mới', align: 'right', render: ({ newPrice }) => formatPrice(newPrice) },
  { header: 'Người đổi', render: ({ changedBy }) => changedBy },
];

interface PriceHistoryModalProps {
  product: Product;
  onClose: () => void;
}

export function PriceHistoryModal({ product, onClose }: PriceHistoryModalProps) {
  const query = usePriceHistory(product.id);
  return (
    <Modal opened onClose={onClose} title={`Lịch sử giá: ${product.name}`} size="xl">
      <QueryState query={query}>
        {(changes) => (
          <DataRows rows={changes} columns={columns} getRowId={({ id }) => id} emptyText="Giá chưa từng thay đổi" />
        )}
      </QueryState>
    </Modal>
  );
}
