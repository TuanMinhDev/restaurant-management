import { Button, Group } from '@mantine/core';
import { TASK_STATUS_LABELS, type Task, type TaskStatus } from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataTable } from '@/components/ui/data-table';
import { FilterSelect } from '@/components/ui/filter-select';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { FilterBar } from '@/components/ui/filter-bar';
import { taskApi } from '../api/task.api';
import { useTasks } from '../hooks/use-tasks';
import { taskColumns } from './task-columns';
import { TaskFormModal } from './task-form-modal';

export function ManagedTaskPanel() {
  const { requiredBranch, selectedId } = useWorkBranch();
  const { params, filters, updateFilters, setPage } = useListParams<{ status?: TaskStatus }>({});
  const query = useTasks({ ...params, scope: 'managed', branchId: selectedId ?? undefined });
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const setStatus = useServiceMutation({
    mutationFn: ({ id, status }: { id: number; status: 'TODO' | 'CANCELLED' }) =>
      taskApi.setStatus(id, { status, note: null }),
    successMessage: 'Đã cập nhật công việc',
  });
  const columns: Column<Task>[] = [
    ...taskColumns,
    { header: 'Chi nhánh', render: ({ branch }) => branch.name },
    {
      header: '',
      align: 'right',
      render: (task) =>
        task.status === 'TODO' || task.status === 'DOING' ? (
          <Group gap="xs" justify="flex-end" wrap="nowrap">
            <Button
              size="xs"
              variant="subtle"
              color="red"
              onClick={() =>
                openConfirmModal({
                  title: 'Hủy công việc',
                  message: `Hủy việc "${task.title}"?`,
                  confirmLabel: 'Hủy việc',
                  isDanger: true,
                  onConfirm: () => setStatus.mutate({ id: task.id, status: 'CANCELLED' }),
                })
              }
            >
              Hủy việc
            </Button>
            <Button size="xs" variant="default" onClick={() => setEditing(task)}>
              Sửa
            </Button>
          </Group>
        ) : (
          <Button size="xs" variant="default" onClick={() => setStatus.mutate({ id: task.id, status: 'TODO' })}>
            Mở lại
          </Button>
        ),
    },
  ];
  const formBranchId = editing && editing !== 'new' ? editing.branch.id : requiredBranch?.id;
  return (
    <>
      <FilterBar>
        <WorkBranchSelect allowAll />
        <FilterSelect
          label="Mọi trạng thái"
          labels={TASK_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => updateFilters({ status })}
        />
        <AddButton ml="auto" onClick={() => setEditing('new')}>
          Giao việc
        </AddButton>
      </FilterBar>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa giao việc nào"
        minWidth={980}
        onPageChange={setPage}
      />
      {editing && formBranchId && (
        <TaskFormModal
          branchId={formBranchId}
          task={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
