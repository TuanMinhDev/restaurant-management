import { Select, type SelectProps } from '@mantine/core';

interface FilterSelectProps<Value extends string> extends Omit<SelectProps, 'value' | 'onChange' | 'data'> {
  label: string;
  labels: Record<Value, string>;
  value: Value | undefined;
  onChange: (value: Value | undefined) => void;
}

export function FilterSelect<Value extends string>({
  label,
  labels,
  value,
  onChange,
  ...props
}: FilterSelectProps<Value>) {
  return (
    <Select
      aria-label={label}
      placeholder={label}
      clearable
      data={Object.entries<string>(labels).map(([key, text]) => ({ value: key, label: text }))}
      value={value ?? null}
      onChange={(next) => onChange((next as Value | null) ?? undefined)}
      {...props}
    />
  );
}
