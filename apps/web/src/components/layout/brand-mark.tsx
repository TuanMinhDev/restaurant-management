export function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="presentation" style={{ flexShrink: 0 }}>
      <rect width="64" height="64" rx="17" fill="var(--mantine-color-brand-6)" />
      <path d="M36 20 41 4" stroke="#e8b04a" strokeWidth="7" strokeLinecap="round" />
      <path d="M12 21H52L47 54a6 6 0 0 1-6 5H23a6 6 0 0 1-6-5Z" fill="#fff" />
      <path d="M15.4 31c5.5-4 11-3.5 16.6 0s11 4 16.6 0L45.5 52a4 4 0 0 1-4 3.5H22.5a4 4 0 0 1-4-3.5Z" fill="#c98a45" />
      <circle cx="25.5" cy="41" r="3.5" fill="#0a3d21" />
      <circle cx="38.5" cy="41" r="3.5" fill="#0a3d21" />
      <path d="M27 47.5q5 4.5 10 0" stroke="#0a3d21" strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="8" y="16" width="48" height="8.5" rx="4.25" fill="#fff" />
    </svg>
  );
}
