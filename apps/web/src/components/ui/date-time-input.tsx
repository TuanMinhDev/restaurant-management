import { TextInput, type TextInputProps } from '@mantine/core';
import { fromDateTimeInput, toDateTimeInput } from '@/lib/format-date';

interface DateTimeInputProps extends Omit<TextInputProps, 'value' | 'defaultValue' | 'onChange'> {
  value?: string | null;
  onChange?: (value: string | null) => void;
}

export function DateTimeInput({ value, onChange, ...props }: DateTimeInputProps) {
  return (
    <TextInput
      type="datetime-local"
      {...props}
      value={value ? toDateTimeInput(value) : ''}
      onChange={({ currentTarget }) =>
        onChange?.(currentTarget.value ? fromDateTimeInput(currentTarget.value).toISOString() : null)
      }
    />
  );
}
