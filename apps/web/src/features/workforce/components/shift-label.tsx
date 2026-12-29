import type { MyShift } from '@restaurant/shared';
import { TwoLineText } from '@/components/ui/two-line-text';
import { formatWeekday } from '@/lib/format-date';

export function ShiftLabel({ shift }: { shift: MyShift }) {
  return (
    <TwoLineText
      title={`${shift.name}, ${formatWeekday(shift.date)}`}
      description={`${shift.startTime} - ${shift.endTime}, ${shift.positionName}`}
    />
  );
}
