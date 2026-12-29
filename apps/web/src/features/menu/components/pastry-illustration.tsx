import type { DrinkStyle } from '../lib/drink-style';

export const CakeSlice = ({ style: { liquid, accent, straw } }: { style: DrinkStyle }) => (
  <>
    <ellipse cx="100" cy="164" rx="76" ry="9" fill="#fff" />
    <ellipse cx="100" cy="166" rx="60" ry="5" fill="#1b2140" opacity="0.08" />
    <path d="M38 88 142 58c14 4 22 16 22 30Z" fill="#fffdf8" />
    <path d="M38 88h126v64a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8Z" fill={liquid} />
    <path d="M38 88h126v14c-8 10-14 0-22 6s-14-6-22 2-16-6-24 0-14-8-22-2-16 4-20-4-10 0-16-4Z" fill="#fffdf8" />
    <path d="M38 126h126v9H38Z" fill="#fffdf8" />
    <path d="M38 146h126v6a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8Z" fill={accent} />
    <path d="M120 40c4-10 12-14 20-14" stroke={accent} strokeWidth="3" strokeLinecap="round" fill="none" />
    <circle cx="118" cy="54" r="14" fill={straw} />
    <circle cx="113" cy="49" r="3.5" fill="#fff" opacity="0.7" />
  </>
);

export const Croissant = ({ style: { liquid, accent } }: { style: DrinkStyle }) => (
  <>
    <ellipse cx="100" cy="152" rx="78" ry="9" fill="#fff" />
    <ellipse cx="100" cy="150" rx="62" ry="5" fill="#1b2140" opacity="0.1" />
    <path
      d="M26 134c-8-12 0-34 18-46 14-22 34-32 56-32s42 10 56 32c18 12 26 34 18 46-6 9-22 8-32-3-10-10-24-15-42-15s-32 5-42 15c-10 11-26 12-32 3Z"
      fill={liquid}
    />
    <path
      d="M44 88c2 16 8 30 16 41M76 61c-3 20 0 40 7 57M124 61c3 20 0 40-7 57M156 88c-2 16-8 30-16 41"
      stroke={accent}
      strokeWidth="5"
      strokeLinecap="round"
      fill="none"
    />
    <path d="M88 68c8-2 16-2 24 0M55 84l8-8" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
  </>
);
