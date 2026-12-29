import { SegmentedControl, Select } from '@mantine/core';
import { useForm } from '@mantine/form';
import { staffReservationSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { diningApi } from '../api/dining.api';
import { useFloor } from '../hooks/use-dining';
import { toTableOptions } from '../lib';
import { ReservationFields, type ReservationFormValues } from './reservation-fields';

type StaffReservationValues = ReservationFormValues & { tableId: string | null; isWaitlist: boolean };

export function ReservationFormModal({ branchId, onClose }: { branchId: number; onClose: () => void }) {
  const { data: areas = [] } = useFloor(branchId);
  const form = useForm<StaffReservationValues>({
    initialValues: {
      branchId: String(branchId),
      customerName: '',
      customerPhone: '',
      guests: 2,
      startsAt: new Date().toISOString(),
      note: '',
      tableId: null,
      isWaitlist: false,
    },
    validate: zod4Resolver(staffReservationSchema),
  });
  const create = useServiceFormMutation(form, {
    mutationFn: (values: StaffReservationValues) => diningApi.createReservation(values),
    successMessage: 'Đã ghi nhận',
    onSuccess: onClose,
  });
  const { isWaitlist } = form.values;
  return (
    <FormModal
      title="Thêm lượt đặt bàn"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <SegmentedControl
        fullWidth
        aria-label="Loại"
        data={[
          { value: 'booking', label: 'Đặt trước' },
          { value: 'waitlist', label: 'Đang chờ bàn' },
        ]}
        value={isWaitlist ? 'waitlist' : 'booking'}
        onChange={(value) => form.setFieldValue('isWaitlist', value === 'waitlist')}
      />
      <ReservationFields form={form} isTimeHidden={isWaitlist} />
      {!isWaitlist && (
        <Select
          label="Giữ bàn"
          placeholder="Xếp sau"
          clearable
          data={toTableOptions(areas)}
          {...form.getInputProps('tableId')}
        />
      )}
    </FormModal>
  );
}
