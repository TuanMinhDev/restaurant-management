import { MonthPickerInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import type { ReactNode } from 'react';

interface MonthInputProps {
  value?: string;
  onChange?: (month: string) => void;
  label?: ReactNode;
  error?: ReactNode;
}

const MONTH_LENGTH = 7;

export function MonthInput({ value, onChange, label, error }: MonthInputProps) {
  return (
    <MonthPickerInput
      valueFormat="[Tháng] MM/YYYY"
      aria-label={label ? undefined : 'Tháng'}
      label={label}
      error={error}
      rightSection={<IconCalendar size={16} />}
      rightSectionPointerEvents="none"
      miw={170}
      value={value ? `${value}-01` : null}
      onChange={(next) => next && onChange?.(next.slice(0, MONTH_LENGTH))}
    />
  );
}
