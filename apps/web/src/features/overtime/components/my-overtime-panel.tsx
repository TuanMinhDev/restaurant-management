import { Button, Group } from '@mantine/core';
import type { OvertimeRequest } from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { overtimeApi } from '../api/overtime.api';
import { useOvertime } from '../hooks/use-overtime';
import { overtimeColumns } from './overtime-columns';
import { OvertimeFormModal } from './overtime-form-modal';

export function MyOvertimePanel() {
  const { params, setPage } = useListParams({ scope: 'mine' as const });
  const query = useOvertime(params);
  const [isCreating, setIsCreating] = useState(false);
  const cancel = useWorkforceMutation({ mutationFn: overtimeApi.cancel, successMessage: 'Đã hủy yêu cầu' });
  const columns: Column<OvertimeRequest>[] = [
    ...overtimeColumns,
    {
      header: '',
      align: 'right',
      render: ({ id, status }) =>
        status === 'PENDING' && (
          <Button size="xs" variant="default" disabled={cancel.isPending} onClick={() => cancel.mutate(id)}>
            Hủy
          </Button>
        ),
    },
  ];
  return (
    <>
      <Group justify="flex-end" mb="md">
        <AddButton onClick={() => setIsCreating(true)}>Báo làm thêm</AddButton>
      </Group>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có giờ làm thêm"
        minWidth={640}
        onPageChange={setPage}
      />
      {isCreating && <OvertimeFormModal onClose={() => setIsCreating(false)} />}
    </>
  );
}
