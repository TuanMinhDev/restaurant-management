import { TextInput } from '@mantine/core';

interface MonthInputProps {
  value: string;
  onChange: (month: string) => void;
}

export function MonthInput({ value, onChange }: MonthInputProps) {
  return (
    <TextInput
      type="month"
      aria-label="Tháng"
      value={value}
      onChange={(event) => event.currentTarget.value && onChange(event.currentTarget.value)}
    />
  );
}
