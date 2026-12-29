import { ActionIcon, Button, Group, Paper } from '@mantine/core';
import type { ShiftTemplate } from '@restaurant/shared';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { scheduleApi } from '../api/schedule.api';
import { useShiftTemplates } from '../hooks/use-schedule';
import { TemplateFormModal } from './template-form-modal';

export function TemplatePanel({ branchId }: { branchId: number }) {
  const query = useShiftTemplates(branchId);
  const [editing, setEditing] = useState<ShiftTemplate | 'new' | null>(null);
  const remove = useWorkforceMutation({ mutationFn: scheduleApi.deleteTemplate, successMessage: 'Đã xóa mẫu ca' });
  const columns: Column<ShiftTemplate>[] = [
    { header: 'Mẫu ca', render: ({ name }) => name },
    { header: 'Giờ làm', render: ({ startTime, endTime }) => `${startTime} - ${endTime}` },
    { header: 'Nghỉ giữa ca', render: ({ breakMinutes }) => `${breakMinutes} phút` },
    {
      header: 'Số người cần',
      render: ({ requirements }) =>
        requirements.map(({ positionName, quantity }) => `${quantity} ${positionName}`).join(', ') || '-',
    },
    {
      header: '',
      align: 'right',
      render: ({ id, name }) => (
        <ActionIcon
          variant="subtle"
          color="red"
          aria-label={`Xóa ${name}`}
          onClick={(event) => {
            event.stopPropagation();
            openConfirmModal({
              title: 'Xóa mẫu ca',
              message: `Xóa mẫu "${name}"? Các lịch đã tạo không bị ảnh hưởng.`,
              confirmLabel: 'Xóa',
              isDanger: true,
              onConfirm: () => remove.mutate(id),
            });
          }}
        >
          <IconTrash size={16} />
        </ActionIcon>
      ),
    },
  ];
  return (
    <>
      <Group justify="flex-end" mb="md">
        <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
          Thêm mẫu ca
        </Button>
      </Group>
      <Paper>
        <QueryState query={query}>
          {(templates) => (
            <DataRows
              rows={templates}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Chưa có mẫu ca"
              onRowClick={setEditing}
            />
          )}
        </QueryState>
      </Paper>
      {editing && (
        <TemplateFormModal
          branchId={branchId}
          template={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
