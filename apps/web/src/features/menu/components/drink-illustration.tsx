import { useId } from 'react';
import { type DrinkStyle, getDrinkStyle } from '../lib/drink-style';
import { CakeSlice, Croissant } from './pastry-illustration';

const LIQUID_PATH = 'M59 78H141L129.5 174a8 8 0 0 1-8 7H78.5a8 8 0 0 1-8-7Z';

const PEARLS = [
  [80, 172],
  [94, 174],
  [108, 173],
  [121, 171],
  [86, 160],
  [101, 161],
  [115, 159],
  [77, 157],
] as const;

const ICE = [
  [68, 86, -10],
  [95, 82, 12],
  [114, 98, -6],
  [79, 110, 16],
] as const;

const SLICE_ANGLES = [0, 45, 90, 135];

const Pearls = ({ accent }: { accent: string }) =>
  PEARLS.map(([x, y]) => (
    <g key={`${x}-${y}`}>
      <circle cx={x} cy={y} r="7.2" fill={accent} />
      <circle cx={x - 2.5} cy={y - 2.5} r="1.9" fill="#fff" opacity="0.55" />
    </g>
  ));

const IceCubes = () =>
  ICE.map(([x, y, angle]) => (
    <rect
      key={`${x}-${y}`}
      x={x}
      y={y}
      width="21"
      height="21"
      rx="5"
      fill="#fff"
      fillOpacity="0.3"
      stroke="#fff"
      strokeOpacity="0.6"
      strokeWidth="1.5"
      transform={`rotate(${angle} ${x + 10} ${y + 10})`}
    />
  ));

const FruitSlice = ({ x, y, radius, color }: { x: number; y: number; radius: number; color: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={radius} fill={color} />
    <circle r={radius * 0.84} fill="#fff" />
    <circle r={radius * 0.74} fill={color} opacity="0.85" />
    {SLICE_ANGLES.map((angle) => (
      <path
        key={angle}
        d={`M0 ${-radius * 0.76}V${radius * 0.76}`}
        stroke="#fff"
        strokeWidth="1.8"
        transform={`rotate(${angle})`}
      />
    ))}
  </g>
);

const WhippedCream = ({ accent }: { accent: string }) => (
  <>
    <path d="M62 58c-4-13 8-19 14-18-1-12 12-17 18-13 3-10 18-9 19 2 11-1 17 9 12 15 10 0 15 8 12 14Z" fill="#fffdf8" />
    <path
      d="M74 46c12 7 38 7 52-2M88 32c8 4 18 4 25-1"
      stroke={accent}
      strokeWidth="4"
      strokeLinecap="round"
      fill="none"
    />
    <path d="M54 58c0-30 20-44 46-44s46 14 46 44Z" fill="#fff" opacity="0.25" />
  </>
);

function Cup({ style, clipId }: { style: DrinkStyle; clipId: string }) {
  const { variant, liquid, accent, straw } = style;
  return (
    <>
      <ellipse cx="100" cy="188" rx="46" ry="5" fill="#1b2140" opacity="0.12" />
      <path d="M116 6 104 60" stroke={straw} strokeWidth="9" strokeLinecap="round" />
      {variant === 'frappe' && <WhippedCream accent={accent} />}
      <path d="M55 60H145L132 177a10 10 0 0 1-10 9H78a10 10 0 0 1-10-9Z" fill="#fff" opacity="0.7" />
      <clipPath id={clipId}>
        <path d={LIQUID_PATH} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect x="50" y="70" width="100" height="120" fill={liquid} />
        {variant === 'layered' && (
          <>
            <path d="M50 124c16-14 30 8 50-3s32-10 50 1v70H50Z" fill={accent} opacity="0.55" />
            <path d="M50 138c18-12 32 9 52-2s30-7 48 2v60H50Z" fill={accent} />
          </>
        )}
        <path d="M103 64 92 172" stroke={straw} strokeWidth="9" opacity="0.28" />
        {variant === 'fruit' && <FruitSlice x={84} y={148} radius={17} color={accent} />}
        {variant !== 'frappe' && <IceCubes />}
        {variant === 'pearl' && <Pearls accent={accent} />}
        <path d="M118 70h30v120h-30Z" fill="#1b2140" opacity="0.06" />
      </g>
      <path d="M67 88 75 160" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
      <rect x="48" y="53" width="104" height="13" rx="6.5" fill="#fff" />
      <rect x="54" y="63" width="92" height="4" rx="2" fill="#1b2140" opacity="0.1" />
      {variant === 'fruit' && <FruitSlice x={143} y={56} radius={21} color={accent} />}
    </>
  );
}

function Picture({ style, clipId }: { style: DrinkStyle; clipId: string }) {
  if (style.variant === 'cake') return <CakeSlice style={style} />;
  if (style.variant === 'croissant') return <Croissant style={style} />;
  return <Cup style={style} clipId={clipId} />;
}

interface DrinkIllustrationProps {
  name: string;
  hasBackground?: boolean;
}

export function DrinkIllustration({ name, hasBackground = true }: DrinkIllustrationProps) {
  const clipId = useId();
  const style = getDrinkStyle(name);
  return (
    <svg
      viewBox="0 0 200 200"
      role="presentation"
      width="100%"
      height="100%"
      style={{ display: 'block', background: hasBackground ? style.background : undefined }}
    >
      <Picture style={style} clipId={clipId} />
    </svg>
  );
}
