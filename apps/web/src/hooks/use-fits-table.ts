import { useMediaQuery } from '@mantine/hooks';
import { useCallback, useState } from 'react';

const MOBILE_QUERY = '(max-width: 47.99em)';
const MIN_WIDTH_RATIO = 0.85;
const COMPACT_WIDTH = 960;

export function useFitsTable(minWidth: number) {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const [width, setWidth] = useState<number | null>(null);
  const [requiredWidth, setRequiredWidth] = useState(minWidth * MIN_WIDTH_RATIO);

  const ref = useCallback((element: HTMLDivElement) => {
    const measure = () => {
      const table = element.querySelector('table');
      setWidth(element.clientWidth);
      if (table && table.scrollWidth > element.clientWidth + 1) setRequiredWidth(table.scrollWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return {
    ref,
    isCards: isMobile || (width !== null && width < requiredWidth),
    isCompact: width !== null && width < COMPACT_WIDTH,
  };
}
