import { Button, Group } from '@mantine/core';
import type { LeaveRequest } from '@restaurant/shared';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { leaveApi } from '../api/leave.api';
import { useLeaveRequests } from '../hooks/use-leave-requests';
import { leaveColumns } from './leave-columns';
import { LeaveFormModal } from './leave-form-modal';

export function MyLeavePanel() {
  const { params, setPage } = useListParams({ scope: 'mine' as const });
  const query = useLeaveRequests(params);
  const [isCreating, setIsCreating] = useState(false);
  const cancel = useWorkforceMutation({ mutationFn: leaveApi.cancel, successMessage: 'Đã hủy đơn' });
  const columns: Column<LeaveRequest>[] = [
    ...leaveColumns,
    {
      header: '',
      align: 'right',
      render: ({ id, status }) =>
        status === 'PENDING' && (
          <Button size="xs" variant="default" disabled={cancel.isPending} onClick={() => cancel.mutate(id)}>
            Hủy đơn
          </Button>
        ),
    },
  ];
  return (
    <>
      <Group justify="flex-end" mb="md">
        <Button leftSection={<IconPlus size={16} />} onClick={() => setIsCreating(true)}>
          Xin nghỉ
        </Button>
      </Group>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có đơn nghỉ"
        minWidth={560}
        onPageChange={setPage}
      />
      {isCreating && <LeaveFormModal onClose={() => setIsCreating(false)} />}
    </>
  );
}
