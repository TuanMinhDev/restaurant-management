import { Button, Group, Menu, Paper } from '@mantine/core';
import {
  ACTIVE_RESERVATION_STATUSES,
  type Reservation,
  diffMinutes,
  formatMinutes,
  getStoreDate,
} from '@restaurant/shared';
import { IconDots } from '@tabler/icons-react';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataRows } from '@/components/ui/data-table';
import { DateInput } from '@/components/ui/date-input';
import { QueryState } from '@/components/ui/query-state';
import { ReasonModal } from '@/components/ui/reason-modal';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { useNow } from '@/hooks/use-now';
import { formatTime } from '@/lib/format-date';
import { diningApi } from '../api/dining.api';
import { useReservations } from '../hooks/use-dining';
import { ReservationFormModal } from './reservation-form-modal';
import { ReservationStatusBadge } from './reservation-status-badge';
import { ReservationTableModal } from './reservation-table-modal';

type Selection = { reservation: Reservation; action: 'confirm' | 'seat' | 'cancel' };

export function ReservationPanel({ branchId }: { branchId: number }) {
  const [date, setDate] = useState(getStoreDate);
  const [isCreating, setIsCreating] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const query = useReservations({ branchId, date });
  const now = useNow();
  const clear = () => setSelection(null);
  const cancel = useServiceMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => diningApi.cancelReservation(id, reason),
    successMessage: 'Đã hủy lượt đặt bàn',
    onSuccess: clear,
  });
  const markNoShow = useServiceMutation({ mutationFn: diningApi.markNoShow, successMessage: 'Đã ghi khách không đến' });

  const columns: Column<Reservation>[] = [
    {
      header: 'Khách',
      render: ({ customerName, customerPhone }) => <TwoLineText title={customerName} description={customerPhone} />,
    },
    {
      header: 'Giờ',
      render: ({ startsAt, isWaitlist, status }) =>
        isWaitlist ? (
          <TwoLineText
            title={`Đến lúc ${formatTime(startsAt)}`}
            description={
              status === 'CONFIRMED' &&
              `Đã chờ ${formatMinutes(Math.max(diffMinutes(new Date(startsAt), new Date(now)), 0))}`
            }
          />
        ) : (
          formatTime(startsAt)
        ),
    },
    { header: 'Số khách', align: 'right', render: ({ guests }) => guests },
    { header: 'Bàn', render: ({ table, isWaitlist }) => table?.name ?? (isWaitlist ? 'Đang chờ bàn' : 'Chưa xếp') },
    { header: 'Ghi chú', render: ({ note, cancelReason }) => cancelReason ?? note },
    { header: 'Trạng thái', render: ({ status }) => <ReservationStatusBadge status={status} /> },
    {
      header: '',
      align: 'right',
      render: (reservation) =>
        ACTIVE_RESERVATION_STATUSES.includes(reservation.status) && (
          <Group gap="xs" justify="flex-end" wrap="nowrap">
            {reservation.status === 'PENDING' ? (
              <Button size="xs" onClick={() => setSelection({ reservation, action: 'confirm' })}>
                Giữ bàn
              </Button>
            ) : (
              <Button size="xs" onClick={() => setSelection({ reservation, action: 'seat' })}>
                Nhận bàn
              </Button>
            )}
            <Menu position="bottom-end">
              <Menu.Target>
                <Button size="xs" variant="default" px={8} aria-label="Thao tác khác">
                  <IconDots size={16} />
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {reservation.status === 'CONFIRMED' && !reservation.isWaitlist && (
                  <Menu.Item onClick={() => setSelection({ reservation, action: 'confirm' })}>Đổi bàn giữ</Menu.Item>
                )}
                {Date.parse(reservation.startsAt) < now && (
                  <Menu.Item onClick={() => markNoShow.mutate(reservation.id)}>Khách không đến</Menu.Item>
                )}
                <Menu.Item color="red" onClick={() => setSelection({ reservation, action: 'cancel' })}>
                  Hủy
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        ),
    },
  ];

  return (
    <>
      <Group mb="md">
        <DateInput
          aria-label="Ngày"
          value={date}
          onChange={({ currentTarget }) => currentTarget.value && setDate(currentTarget.value)}
        />
        <AddButton ml="auto" onClick={() => setIsCreating(true)}>
          Thêm lượt đặt
        </AddButton>
      </Group>
      <Paper>
        <QueryState query={query}>
          {(reservations) => (
            <DataRows
              rows={reservations}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Ngày này chưa có khách đặt bàn"
              minWidth={860}
            />
          )}
        </QueryState>
      </Paper>
      {isCreating && <ReservationFormModal branchId={branchId} onClose={() => setIsCreating(false)} />}
      {selection?.action === 'cancel' && (
        <ReasonModal
          title={`Hủy bàn của ${selection.reservation.customerName}`}
          submitLabel="Hủy đặt bàn"
          isSubmitting={cancel.isPending}
          onSubmit={(reason) => cancel.mutate({ id: selection.reservation.id, reason })}
          onClose={clear}
        />
      )}
      {selection && selection.action !== 'cancel' && (
        <ReservationTableModal reservation={selection.reservation} mode={selection.action} onClose={clear} />
      )}
    </>
  );
}
