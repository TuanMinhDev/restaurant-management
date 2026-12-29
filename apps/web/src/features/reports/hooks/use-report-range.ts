import { addDays, getStoreDate } from '@restaurant/shared';
import { useState } from 'react';

const DEFAULT_RANGE_DAYS = 14;

export function useReportRange(days = DEFAULT_RANGE_DAYS) {
  const [range, setRange] = useState(() => {
    const to = getStoreDate();
    return { from: addDays(to, 1 - days), to };
  });
  return { range, setRange };
}
