import { Badge, Group, Paper } from '@mantine/core';
import type { Warehouse } from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useWarehouses } from '../hooks/use-inventory';
import { WarehouseFormModal } from './warehouse-form-modal';

const columns: Column<Warehouse>[] = [
  { header: 'Kho', render: ({ name, code }) => <TwoLineText title={name} description={code} /> },
  { header: 'Chi nhánh', render: ({ branch }) => branch?.name ?? 'Kho tổng' },
  { header: 'Người phụ trách', render: ({ keepers }) => keepers.map(({ name }) => name).join(', ') || '-' },
  {
    header: 'Vai trò',
    render: ({ isSalesDefault }) => (isSalesDefault ? <Badge color="turmeric">Trừ hàng khi bán</Badge> : '-'),
  },
  {
    header: 'Trạng thái',
    render: ({ isActive }) => (isActive ? <Badge>Đang dùng</Badge> : <Badge color="gray">Ngừng dùng</Badge>),
  },
];

export function WarehousePanel() {
  const query = useWarehouses(true);
  const [editing, setEditing] = useState<Warehouse | 'new' | null>(null);
  return (
    <>
      <Group justify="flex-end" mb="md">
        <AddButton onClick={() => setEditing('new')}>Thêm kho</AddButton>
      </Group>
      <Paper>
        <QueryState query={query}>
          {(warehouses) => (
            <DataRows
              rows={warehouses}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Chưa có kho"
              onRowClick={setEditing}
            />
          )}
        </QueryState>
      </Paper>
      {editing && (
        <WarehouseFormModal warehouse={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}
