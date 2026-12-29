import { DateInput } from './date-input';

interface DateRangeInputProps {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}

export function DateRangeInput({ from, to, onChange }: DateRangeInputProps) {
  return (
    <>
      <DateInput
        aria-label="Từ ngày"
        value={from}
        onChange={(value) => value && onChange({ from: value, to: value > to ? value : to })}
      />
      <DateInput
        aria-label="Đến ngày"
        value={to}
        onChange={(value) => value && onChange({ from: value < from ? value : from, to: value })}
      />
    </>
  );
}
