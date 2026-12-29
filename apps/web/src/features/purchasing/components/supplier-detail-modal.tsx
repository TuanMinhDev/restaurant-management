import { Button, Group, Modal, SimpleGrid, Stack, Title } from '@mantine/core';
import {
  PERMISSIONS,
  type SupplierDetail,
  type SupplierPrice,
  formatCurrency,
  formatPercent,
} from '@restaurant/shared';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataRows } from '@/components/ui/data-table';
import { DetailField } from '@/components/ui/detail-field';
import { QueryState } from '@/components/ui/query-state';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useInventoryMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { formatDateTime } from '@/lib/format-date';
import { supplierApi } from '../api/purchasing.api';
import { useSupplier } from '../hooks/use-purchasing';
import { SupplierFormModal } from './supplier-form-modal';
import { SupplierPriceForm } from './supplier-price-form';

const priceColumns: Column<SupplierPrice>[] = [
  { header: 'Mặt hàng', render: ({ item }) => item.name },
  { header: 'Báo giá', align: 'right', render: ({ price, unitName }) => `${formatCurrency(price)}/${unitName}` },
  {
    header: 'Quy về đơn vị gốc',
    align: 'right',
    render: ({ unitCost, item }) => `${formatCurrency(unitCost)}/${item.unit}`,
  },
  { header: 'Cập nhật', render: ({ updatedAt }) => formatDateTime(updatedAt) },
];

function SupplierContent({ supplier }: { supplier: SupplierDetail }) {
  const canManage = usePermissions().can(PERMISSIONS.PURCHASE_MANAGE);
  const { performance } = supplier;
  const removePrice = useInventoryMutation({
    mutationFn: (itemId: number) => supplierApi.removePrice(supplier.id, itemId),
    successMessage: 'Đã bỏ báo giá',
  });
  const removeColumn: Column<SupplierPrice> = {
    header: '',
    align: 'right',
    render: ({ item }) => (
      <Button
        size="xs"
        variant="subtle"
        color="red"
        onClick={() =>
          openConfirmModal({
            title: 'Bỏ báo giá',
            message: `${supplier.name} sẽ không còn trong danh sách bán ${item.name}. Lịch sử giá vẫn được giữ.`,
            confirmLabel: 'Bỏ báo giá',
            isDanger: true,
            onConfirm: () => removePrice.mutate(item.id),
          })
        }
      >
        Bỏ
      </Button>
    ),
  };
  return (
    <Stack>
      <SimpleGrid cols={{ base: 2, sm: 4 }}>
        <DetailField label="Người liên hệ" value={supplier.contactName} />
        <DetailField label="Điện thoại" value={supplier.phone} />
        <DetailField label="Mã số thuế" value={supplier.taxCode} />
        <DetailField label="Hạn thanh toán" value={`${supplier.paymentTermDays} ngày`} />
        <DetailField label="Đã mua" value={formatCurrency(performance.purchasedValue)} />
        <DetailField label="Còn nợ" value={formatCurrency(performance.outstandingAmount)} />
        <DetailField
          label="Hàng đạt"
          value={performance.acceptedPercent === null ? 'Chưa có' : formatPercent(performance.acceptedPercent)}
        />
        <DetailField
          label="Giao đúng hạn"
          value={performance.onTimePercent === null ? 'Chưa có' : formatPercent(performance.onTimePercent)}
        />
      </SimpleGrid>
      {supplier.note && <DetailField label="Ghi chú" value={supplier.note} />}
      <Title order={3} fz={15}>
        Bảng giá
      </Title>
      <DataRows
        rows={supplier.prices}
        columns={canManage ? [...priceColumns, removeColumn] : priceColumns}
        getRowId={({ item }) => item.id}
        emptyText="Chưa có báo giá"
        minWidth={620}
      />
      {canManage && <SupplierPriceForm supplierId={supplier.id} />}
    </Stack>
  );
}

interface SupplierDetailModalProps {
  supplierId: number;
  onClose: () => void;
}

export function SupplierDetailModal({ supplierId, onClose }: SupplierDetailModalProps) {
  const canManage = usePermissions().can(PERMISSIONS.PURCHASE_MANAGE);
  const query = useSupplier(supplierId);
  const [isEditing, setIsEditing] = useState(false);
  if (isEditing && query.data) return <SupplierFormModal supplier={query.data} onClose={() => setIsEditing(false)} />;
  return (
    <Modal opened onClose={onClose} title={query.data?.name ?? 'Nhà cung cấp'} size="xl">
      <Stack>
        <QueryState query={query}>{(supplier) => <SupplierContent supplier={supplier} />}</QueryState>
        {canManage && (
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setIsEditing(true)}>
              Sửa thông tin
            </Button>
          </Group>
        )}
      </Stack>
    </Modal>
  );
}
