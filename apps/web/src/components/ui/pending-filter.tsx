import { SegmentedControl } from '@mantine/core';

interface PendingFilterProps {
  isPending: boolean;
  onChange: (isPending: boolean) => void;
}

export function PendingFilter({ isPending, onChange }: PendingFilterProps) {
  return (
    <SegmentedControl
      aria-label="Lọc theo trạng thái"
      value={isPending ? 'pending' : 'all'}
      onChange={(value) => onChange(value === 'pending')}
      data={[
        { value: 'pending', label: 'Chờ duyệt' },
        { value: 'all', label: 'Tất cả' },
      ]}
    />
  );
}
