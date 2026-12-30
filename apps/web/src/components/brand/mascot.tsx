interface MascotProps {
  size?: number;
  isWaving?: boolean;
}

export function MascotFigure({ isWaving = false }: { isWaving?: boolean }) {
  return (
    <>
      <circle cx="46" cy="54" r="24" fill="#3b2a20" />
      <circle cx="154" cy="54" r="24" fill="#3b2a20" />
      <path d="M32 118C32 62 62 36 100 36s68 26 68 82c0 32-18 50-68 50s-68-18-68-50Z" fill="#3b2a20" />
      <path d="M36 204c2-30 28-44 64-44s62 14 64 44Z" fill="#fff" />
      <path d="M70 204l5-34q25 10 50 0l5 34Z" fill="#0a78ad" />
      {isWaving && (
        <>
          <path d="M158 196c10-14 20-30 26-52" stroke="#fff" strokeWidth="22" strokeLinecap="round" fill="none" />
          <circle cx="186" cy="136" r="15" fill="#ffe2c9" />
        </>
      )}
      <rect x="88" y="150" width="24" height="20" rx="8" fill="#f3c9a6" />
      <circle cx="47" cy="118" r="9" fill="#ffe2c9" />
      <circle cx="153" cy="118" r="9" fill="#ffe2c9" />
      <ellipse cx="100" cy="114" rx="54" ry="50" fill="#ffe2c9" />
      <path
        d="M46 110C44 68 74 52 100 52s56 16 54 58c-8-22-26-32-42-24-4-10-20-10-24 0-16-8-34 2-42 24Z"
        fill="#3b2a20"
      />
      <path d="M100 42V20" stroke="#1a8548" strokeWidth="5" strokeLinecap="round" />
      <path d="M100 24C84 22 76 10 78 2c14 0 24 10 22 22Z" fill="#35a862" />
      <path d="M100 24c16 0 26-10 26-20-14-2-26 6-26 20Z" fill="#5abd7e" />
      <ellipse cx="80" cy="120" rx="6.5" ry="8.5" fill="#2a1c14" />
      <circle cx="82.5" cy="116.5" r="2.4" fill="#fff" />
      <ellipse cx="120" cy="120" rx="6.5" ry="8.5" fill="#2a1c14" />
      <circle cx="122.5" cy="116.5" r="2.4" fill="#fff" />
      <ellipse cx="66" cy="136" rx="10" ry="6.5" fill="#ff9aa0" opacity=".65" />
      <ellipse cx="134" cy="136" rx="10" ry="6.5" fill="#ff9aa0" opacity=".65" />
      <path d="M90 137q10 13 20 0-10 4-20 0Z" fill="#c2413a" />
    </>
  );
}

export function Mascot({ size = 120, isWaving = false }: MascotProps) {
  return (
    <svg viewBox="0 0 204 206" width={size} height={size} role="presentation" style={{ flexShrink: 0 }}>
      <MascotFigure isWaving={isWaving} />
    </svg>
  );
}
