import { NumberInput, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { DateTimeInput } from '@/components/ui/date-time-input';

export type ReservationFormValues = {
  branchId: string;
  customerName: string;
  customerPhone: string;
  guests: number;
  startsAt: string;
  note: string;
};

interface ReservationFieldsProps<Values extends ReservationFormValues> {
  form: UseFormReturnType<Values>;
  isTimeHidden?: boolean;
}

export function ReservationFields<Values extends ReservationFormValues>({
  form,
  isTimeHidden,
}: ReservationFieldsProps<Values>) {
  return (
    <>
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        {!isTimeHidden && <DateTimeInput label="Giờ đến" {...form.getInputProps('startsAt')} />}
        <NumberInput label="Số khách" min={1} max={100} {...form.getInputProps('guests')} />
        <TextInput label="Tên người đặt" autoComplete="name" {...form.getInputProps('customerName')} />
        <TextInput label="Số điện thoại" type="tel" autoComplete="tel" {...form.getInputProps('customerPhone')} />
      </SimpleGrid>
      <Textarea
        label="Ghi chú"
        placeholder="Ghế trẻ em, tiệc sinh nhật..."
        autosize
        minRows={2}
        {...form.getInputProps('note')}
      />
    </>
  );
}
