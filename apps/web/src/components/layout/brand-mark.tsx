import { useId } from 'react';
import { MascotFigure } from '@/components/brand/mascot';

export function BrandMark({ size = 38 }: { size?: number }) {
  const clipId = useId();

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="presentation" style={{ flexShrink: 0 }}>
      <clipPath id={clipId}>
        <circle cx="100" cy="100" r="88" />
      </clipPath>
      <circle cx="100" cy="100" r="100" fill="var(--mantine-color-brand-6)" />
      <circle cx="100" cy="100" r="88" fill="#e6f4fb" />
      <g clipPath={`url(#${clipId})`}>
        <g transform="translate(14 18) scale(.86)">
          <MascotFigure />
        </g>
      </g>
    </svg>
  );
}
