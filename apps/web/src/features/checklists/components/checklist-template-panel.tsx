import { Badge, Button, Group, Paper } from '@mantine/core';
import { CHECKLIST_MOMENT_LABELS, type ChecklistTemplate } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { useChecklistTemplates } from '../hooks/use-checklists';
import { ChecklistFormModal } from './checklist-form-modal';

const columns: Column<ChecklistTemplate>[] = [
  { header: 'Checklist', render: ({ name }) => name },
  { header: 'Thời điểm', render: ({ moment }) => CHECKLIST_MOMENT_LABELS[moment] },
  { header: 'Xong trước', render: ({ dueTime }) => dueTime ?? '-' },
  { header: 'Số việc', align: 'right', render: ({ items }) => items.length },
  {
    header: 'Trạng thái',
    render: ({ isActive }) => (isActive ? <Badge>Đang dùng</Badge> : <Badge color="gray">Ngừng dùng</Badge>),
  },
];

export function ChecklistTemplatePanel({ branchId }: { branchId: number }) {
  const query = useChecklistTemplates(branchId);
  const [editing, setEditing] = useState<ChecklistTemplate | 'new' | null>(null);
  return (
    <>
      <Group justify="flex-end" mb="md">
        <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
          Thêm checklist
        </Button>
      </Group>
      <Paper>
        <QueryState query={query}>
          {(templates) => (
            <DataRows
              rows={templates}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Chưa có checklist"
              minWidth={560}
              onRowClick={setEditing}
            />
          )}
        </QueryState>
      </Paper>
      {editing && (
        <ChecklistFormModal
          branchId={branchId}
          template={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
