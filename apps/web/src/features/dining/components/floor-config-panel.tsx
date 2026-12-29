import { Badge, Button, Group, Stack } from '@mantine/core';
import type { FloorArea, FloorTable } from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataRows } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { diningApi } from '../api/dining.api';
import { useFloor } from '../hooks/use-dining';
import { AreaFormModal } from './area-form-modal';
import { TableFormModal } from './table-form-modal';

const columns: Column<FloorTable>[] = [
  { header: 'Bàn', render: ({ name }) => name },
  { header: 'Số ghế', align: 'right', render: ({ seats }) => seats },
  {
    header: 'Trạng thái',
    render: ({ isActive }) => (isActive ? <Badge>Đang dùng</Badge> : <Badge color="gray">Ngừng dùng</Badge>),
  },
];

export function FloorConfigPanel({ branchId }: { branchId: number }) {
  const query = useFloor(branchId);
  const [editingArea, setEditingArea] = useState<FloorArea | 'new' | null>(null);
  const [editingTable, setEditingTable] = useState<{ areaId: number; table: FloorTable | null } | null>(null);
  const remove = useServiceMutation({ mutationFn: diningApi.removeArea, successMessage: 'Đã xóa khu vực' });
  return (
    <>
      <Group justify="flex-end" mb="md">
        <AddButton onClick={() => setEditingArea('new')}>Thêm khu vực</AddButton>
      </Group>
      <QueryState query={query}>
        {(areas) =>
          areas.length === 0 ? (
            <EmptyState title="Chưa có khu vực" description="Thêm khu vực trước, sau đó thêm bàn vào từng khu." />
          ) : (
            <Stack>
              {areas.map((area) => (
                <Section
                  key={area.id}
                  title={area.name}
                  actions={
                    <Group gap="xs">
                      {area.tables.length === 0 && (
                        <Button
                          size="xs"
                          variant="subtle"
                          color="red"
                          onClick={() =>
                            openConfirmModal({
                              title: 'Xóa khu vực',
                              message: `Xóa khu vực ${area.name}?`,
                              confirmLabel: 'Xóa',
                              isDanger: true,
                              onConfirm: () => remove.mutate(area.id),
                            })
                          }
                        >
                          Xóa
                        </Button>
                      )}
                      <Button size="xs" variant="default" onClick={() => setEditingArea(area)}>
                        Sửa
                      </Button>
                      <Button size="xs" onClick={() => setEditingTable({ areaId: area.id, table: null })}>
                        Thêm bàn
                      </Button>
                    </Group>
                  }
                >
                  <DataRows
                    rows={area.tables}
                    columns={columns}
                    getRowId={({ id }) => id}
                    emptyText="Khu vực chưa có bàn"
                    minWidth={360}
                    onRowClick={(table) => setEditingTable({ areaId: area.id, table })}
                  />
                </Section>
              ))}
            </Stack>
          )
        }
      </QueryState>
      {editingArea && (
        <AreaFormModal
          branchId={branchId}
          area={editingArea === 'new' ? null : editingArea}
          onClose={() => setEditingArea(null)}
        />
      )}
      {editingTable && query.data && (
        <TableFormModal areas={query.data} {...editingTable} onClose={() => setEditingTable(null)} />
      )}
    </>
  );
}
