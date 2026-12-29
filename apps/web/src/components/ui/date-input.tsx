import { DateInput as MantineDateInput, type DateInputProps as MantineDateInputProps } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';

export interface DateInputProps extends Omit<MantineDateInputProps, 'value' | 'defaultValue' | 'onChange'> {
  value?: string | null;
  onChange?: (value: string) => void;
}

export function DateInput({ value, onChange, ...props }: DateInputProps) {
  return (
    <MantineDateInput
      valueFormat="DD/MM/YYYY"
      placeholder="Chọn ngày"
      rightSection={<IconCalendar size={16} />}
      rightSectionPointerEvents="none"
      {...props}
      value={value || null}
      onChange={(next) => onChange?.(next ?? '')}
    />
  );
}
