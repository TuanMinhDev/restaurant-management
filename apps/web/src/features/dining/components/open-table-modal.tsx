import { Alert, NumberInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type FloorTable, openTableSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { CustomerPhoneField } from '@/features/customers/components/customer-phone-field';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { formatTime } from '@/lib/format-date';
import { diningApi } from '../api/dining.api';

type OpenTableFormValues = { tableId: number; guests: number; customerPhone: string };

interface OpenTableModalProps {
  table: FloorTable;
  onOpened: (sessionId: number) => void;
  onClose: () => void;
}

export function OpenTableModal({ table, onOpened, onClose }: OpenTableModalProps) {
  const form = useForm<OpenTableFormValues>({
    initialValues: { tableId: table.id, guests: Math.min(table.seats, 2), customerPhone: '' },
    validate: zod4Resolver(openTableSchema),
  });
  const open = useServiceFormMutation(form, {
    mutationFn: (values: OpenTableFormValues) => diningApi.openTable(values),
    onSuccess: ({ id }: { id: number }) => onOpened(id),
  });
  const { nextReservation } = table;
  return (
    <FormModal
      title={`Mở bàn ${table.name}`}
      submitLabel="Mở bàn"
      isSubmitting={open.isPending}
      onSubmit={form.onSubmit((values) => open.mutate(values))}
      onClose={onClose}
    >
      {nextReservation && (
        <Alert color="orange">
          Bàn đã giữ cho {nextReservation.customerName} lúc {formatTime(nextReservation.startsAt)}. Nếu khách này đến,
          hãy nhận bàn ở tab Đặt bàn.
        </Alert>
      )}
      <NumberInput label="Số khách" min={1} max={100} data-autofocus {...form.getInputProps('guests')} />
      <CustomerPhoneField
        value={form.values.customerPhone}
        error={form.errors.customerPhone}
        onChange={(phone) => form.setFieldValue('customerPhone', phone)}
      />
    </FormModal>
  );
}
