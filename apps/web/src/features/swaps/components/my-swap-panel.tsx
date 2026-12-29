import { Button, Group } from '@mantine/core';
import type { ShiftSwap } from '@restaurant/shared';
import { type Column, DataTable } from '@/components/ui/data-table';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { swapApi } from '../api/swap.api';
import { useSwaps } from '../hooks/use-swaps';
import { swapColumns } from './swap-columns';

export function MySwapPanel() {
  const { data: user } = useCurrentUser();
  const { params, setPage } = useListParams({ scope: 'mine' as const });
  const query = useSwaps(params);
  const cancel = useWorkforceMutation({ mutationFn: swapApi.cancel, successMessage: 'Đã hủy yêu cầu' });
  const respond = useWorkforceMutation({
    mutationFn: ({ id, isAccepted }: { id: number; isAccepted: boolean }) => swapApi.respond(id, isAccepted),
    successMessage: 'Đã trả lời',
  });

  const renderActions = ({ id, status, requester, coworker }: ShiftSwap) => {
    if (status === 'PENDING_COWORKER' && coworker.id === user?.id) {
      return (
        <Group gap="xs" justify="flex-end" wrap="nowrap">
          <Button
            size="xs"
            variant="default"
            disabled={respond.isPending}
            onClick={() => respond.mutate({ id, isAccepted: false })}
          >
            Từ chối
          </Button>
          <Button size="xs" loading={respond.isPending} onClick={() => respond.mutate({ id, isAccepted: true })}>
            Đồng ý
          </Button>
        </Group>
      );
    }
    const isCancellable = status === 'PENDING_COWORKER' || status === 'PENDING_MANAGER';
    if (!isCancellable || requester.id !== user?.id) return null;
    return (
      <Button size="xs" variant="default" disabled={cancel.isPending} onClick={() => cancel.mutate(id)}>
        Hủy
      </Button>
    );
  };
  const columns: Column<ShiftSwap>[] = [...swapColumns, { header: '', align: 'right', render: renderActions }];

  return (
    <DataTable
      query={query}
      columns={columns}
      getRowId={({ id }) => id}
      emptyText="Chưa có yêu cầu đổi ca. Mở tab Lịch của tôi để xin đổi."
      minWidth={900}
      onPageChange={setPage}
    />
  );
}
