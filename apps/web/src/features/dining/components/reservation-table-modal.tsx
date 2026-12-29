import { Select, Text } from '@mantine/core';
import type { Reservation } from '@restaurant/shared';
import { type FormEvent, useState } from 'react';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { diningApi } from '../api/dining.api';
import { useFloor } from '../hooks/use-dining';
import { toTableOptions } from '../lib';

interface ReservationTableModalProps {
  reservation: Reservation;
  mode: 'confirm' | 'seat';
  onClose: () => void;
}

export function ReservationTableModal({ reservation, mode, onClose }: ReservationTableModalProps) {
  const { data: areas = [] } = useFloor(reservation.branch.id);
  const [tableId, setTableId] = useState(reservation.table ? String(reservation.table.id) : null);
  const isSeating = mode === 'seat';
  const save = useServiceMutation({
    mutationFn: async (id: number) => {
      if (isSeating) await diningApi.seatReservation(reservation.id, id);
      else await diningApi.confirmReservation(reservation.id, id);
    },
    successMessage: isSeating ? 'Đã mở bàn cho khách' : 'Đã giữ bàn',
    onSuccess: onClose,
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(Number(tableId));
  };
  return (
    <FormModal
      title={isSeating ? 'Khách đã đến' : 'Giữ bàn cho khách'}
      submitLabel={isSeating ? 'Mở bàn' : 'Giữ bàn'}
      canSubmit={tableId !== null}
      isSubmitting={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <Text size="sm">
        {reservation.customerName}, {reservation.guests} khách
      </Text>
      <Select
        label="Bàn"
        placeholder="Chọn bàn"
        data={toTableOptions(areas, ({ visit }) => !isSeating || !visit)}
        value={tableId}
        onChange={setTableId}
      />
    </FormModal>
  );
}
