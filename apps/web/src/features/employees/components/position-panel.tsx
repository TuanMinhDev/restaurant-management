import { Badge, Button, Group, Paper } from '@mantine/core';
import type { Position } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { usePositions } from '../hooks/use-employees';
import { PositionFormModal } from './position-form-modal';

const columns: Column<Position>[] = [
  { header: 'Vị trí', render: ({ name }) => name },
  {
    header: 'Trạng thái',
    render: ({ isActive }) => (isActive ? <Badge>Đang dùng</Badge> : <Badge color="gray">Ngừng dùng</Badge>),
  },
];

export function PositionPanel({ canManage }: { canManage: boolean }) {
  const query = usePositions();
  const [editing, setEditing] = useState<Position | 'new' | null>(null);
  return (
    <>
      {canManage && (
        <Group justify="flex-end" mb="md">
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Thêm vị trí
          </Button>
        </Group>
      )}
      <Paper>
        <QueryState query={query}>
          {(positions) => (
            <DataRows
              rows={positions}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Chưa có vị trí"
              minWidth={320}
              onRowClick={canManage ? setEditing : undefined}
            />
          )}
        </QueryState>
      </Paper>
      {editing && <PositionFormModal position={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
