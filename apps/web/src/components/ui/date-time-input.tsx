import { DateTimePicker, type DateTimePickerProps } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import { fromDateTimeInput, toDateTimeInput } from '@/lib/format-date';

interface DateTimeInputProps extends Omit<DateTimePickerProps, 'value' | 'defaultValue' | 'onChange' | 'type'> {
  value?: string | null;
  onChange?: (value: string | null) => void;
}

export function DateTimeInput({ value, onChange, ...props }: DateTimeInputProps) {
  return (
    <DateTimePicker
      valueFormat="HH:mm DD/MM/YYYY"
      placeholder="Chọn ngày giờ"
      rightSection={<IconCalendar size={16} />}
      rightSectionPointerEvents="none"
      submitButtonProps={{ 'aria-label': 'Xong' }}
      {...props}
      value={value ? toDateTimeInput(value).replace('T', ' ') : null}
      onChange={(next) => onChange?.(next ? fromDateTimeInput(next.replace(' ', 'T')).toISOString() : null)}
    />
  );
}
