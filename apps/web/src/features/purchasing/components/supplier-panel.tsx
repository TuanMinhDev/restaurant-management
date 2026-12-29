import { Badge, Group, Paper } from '@mantine/core';
import { PERMISSIONS, type Supplier } from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useSuppliers } from '../hooks/use-purchasing';
import { SupplierDetailModal } from './supplier-detail-modal';
import { SupplierFormModal } from './supplier-form-modal';

const columns: Column<Supplier>[] = [
  { header: 'Nhà cung cấp', render: ({ name, code }) => <TwoLineText title={name} description={code} /> },
  {
    header: 'Liên hệ',
    render: ({ contactName, phone }) => <TwoLineText title={contactName ?? '-'} description={phone} />,
  },
  { header: 'Hạn thanh toán', render: ({ paymentTermDays }) => `${paymentTermDays} ngày` },
  {
    header: 'Trạng thái',
    render: ({ isActive }) => (isActive ? <Badge>Đang hợp tác</Badge> : <Badge color="gray">Ngừng hợp tác</Badge>),
  },
];

export function SupplierPanel() {
  const canManage = usePermissions().can(PERMISSIONS.PURCHASE_MANAGE);
  const query = useSuppliers();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  return (
    <>
      {canManage && (
        <Group justify="flex-end" mb="md">
          <AddButton onClick={() => setIsCreating(true)}>Thêm nhà cung cấp</AddButton>
        </Group>
      )}
      <Paper>
        <QueryState query={query}>
          {(suppliers) => (
            <DataRows
              rows={suppliers}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Chưa có nhà cung cấp"
              onRowClick={({ id }) => setSelectedId(id)}
            />
          )}
        </QueryState>
      </Paper>
      {selectedId && <SupplierDetailModal supplierId={selectedId} onClose={() => setSelectedId(null)} />}
      {isCreating && <SupplierFormModal supplier={null} onClose={() => setIsCreating(false)} />}
    </>
  );
}
