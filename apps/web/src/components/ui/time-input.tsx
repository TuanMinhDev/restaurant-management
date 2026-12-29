import { TimePicker, type TimePickerProps } from '@mantine/dates';

interface TimeInputProps extends Omit<TimePickerProps, 'value' | 'defaultValue'> {
  value?: string | null;
}

export function TimeInput({ value, ...props }: TimeInputProps) {
  return (
    <TimePicker
      withDropdown
      minutesStep={5}
      hoursInputLabel="Giờ"
      minutesInputLabel="Phút"
      {...props}
      value={value ?? ''}
    />
  );
}
