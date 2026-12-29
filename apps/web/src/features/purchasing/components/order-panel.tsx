import { Badge, Group } from '@mantine/core';
import {
  PERMISSIONS,
  PURCHASE_ORDER_STATUS_LABELS,
  type PurchaseOrder,
  type PurchaseOrderStatus,
  formatCurrency,
} from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { TwoLineText } from '@/components/ui/two-line-text';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { ReceiptFormModal } from '@/features/inventory/components/receipt-form-modal';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { usePurchaseOrders } from '../hooks/use-purchasing';
import { OrderDetailModal } from './order-detail-modal';
import { OrderFormModal } from './order-form-modal';
import { PurchaseOrderStatusBadge } from './purchasing-badges';
import { SupplierSelect } from './supplier-select';

const columns: Column<PurchaseOrder>[] = [
  {
    header: 'Đơn đặt',
    render: ({ code, createdAt }) => <TwoLineText title={code} description={formatDateTime(createdAt)} />,
  },
  { header: 'Nhà cung cấp', render: ({ supplier }) => supplier.name },
  {
    header: 'Dự kiến giao',
    render: ({ expectedOn, isLate }) => (
      <Group gap="xs">
        {expectedOn ? formatDay(expectedOn) : '-'}
        {isLate && <Badge color="red">Trễ</Badge>}
      </Group>
    ),
  },
  { header: 'Tổng tiền', align: 'right', render: ({ total }) => formatCurrency(total) },
  { header: 'Trạng thái', render: ({ status }) => <PurchaseOrderStatusBadge status={status} /> },
];

interface OrderFilters {
  status?: PurchaseOrderStatus;
  supplierId?: number;
}

export function OrderPanel({ warehouseId }: { warehouseId: number }) {
  const canOrder = usePermissions().can(PERMISSIONS.PURCHASE_APPROVE);
  const { params, filters, updateFilters, setPage } = useListParams<OrderFilters>({});
  const query = usePurchaseOrders({ ...params, warehouseId });
  const [selected, setSelected] = useState<PurchaseOrder | null>(null);
  const [receiving, setReceiving] = useState<PurchaseOrder | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  return (
    <>
      <FilterBar>
        <FilterSelect
          label="Mọi trạng thái"
          labels={PURCHASE_ORDER_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
        <SupplierSelect
          aria-label="Nhà cung cấp"
          placeholder="Mọi nhà cung cấp"
          clearable
          value={filters.supplierId ? String(filters.supplierId) : null}
          onChange={(value) => updateFilters({ supplierId: value ? Number(value) : undefined })}
        />
        {canOrder && (
          <AddButton ml="auto" onClick={() => setIsCreating(true)}>
            Tạo đơn đặt
          </AddButton>
        )}
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có đơn đặt hàng"
        minWidth={820}
        onRowClick={setSelected}
        onPageChange={setPage}
      />
      {selected && (
        <OrderDetailModal
          order={selected}
          onReceive={() => {
            setReceiving(selected);
            setSelected(null);
          }}
          onClose={() => setSelected(null)}
        />
      )}
      {receiving && <ReceiptFormModal warehouseId={warehouseId} order={receiving} onClose={() => setReceiving(null)} />}
      {isCreating && <OrderFormModal warehouseId={warehouseId} onClose={() => setIsCreating(false)} />}
    </>
  );
}
