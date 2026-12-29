import { useEffect, useState } from 'react';

const TOLERANCE = 12;

export function useActiveSection(sectionIds: string[], offset: number) {
  const key = sectionIds.join(',');
  const [activeId, setActiveId] = useState<string | null>(null);
  useEffect(() => {
    const ids = key ? key.split(',') : [];
    const update = () => {
      let current = ids[0] ?? null;
      for (const id of ids) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top - offset <= TOLERANCE) current = id;
      }
      setActiveId(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [key, offset]);
  return activeId;
}
