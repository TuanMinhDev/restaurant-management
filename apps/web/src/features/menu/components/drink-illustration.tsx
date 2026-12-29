import { type DrinkStyle, getDrinkStyle } from '../lib/drink-style';

const PEARLS = [
  [44, 98],
  [53, 101],
  [62, 100],
  [71, 98],
  [48, 91],
  [58, 93],
  [68, 91],
] as const;

const ICE = [
  [44, 50, -12],
  [60, 47, 10],
  [50, 65, 18],
] as const;

function Pearls({ accent }: DrinkStyle) {
  return PEARLS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.2" fill={accent} />);
}

function IceCubes() {
  return ICE.map(([x, y, angle]) => (
    <rect
      key={`${x}-${y}`}
      x={x}
      y={y}
      width="13"
      height="13"
      rx="3"
      fill="#fff"
      opacity="0.38"
      transform={`rotate(${angle} ${x + 6} ${y + 6})`}
    />
  ));
}

function FruitSlice({ accent }: DrinkStyle) {
  return (
    <g>
      <circle cx="72" cy="70" r="11" fill={accent} />
      <circle cx="72" cy="70" r="8.5" fill="#fff" opacity="0.55" />
      <path d="M72 62v16M64 70h16M66.5 64.5l11 11M77.5 64.5l-11 11" stroke={accent} strokeWidth="1.4" />
    </g>
  );
}

function Cup({ style }: { style: DrinkStyle }) {
  const { variant, liquid, accent } = style;
  const isFrappe = variant === 'frappe';
  return (
    <>
      <path d="M66 6 60 40" stroke={accent} strokeWidth="5" strokeLinecap="round" />
      <path d="M34 34h52l-6 72a6 6 0 0 1-6 5H46a6 6 0 0 1-6-5Z" fill="#fff" opacity="0.75" />
      <path d="M36.2 44h47.6l-5 60a4 4 0 0 1-4 4H45.2a4 4 0 0 1-4-4Z" fill={liquid} />
      {variant === 'layered' && <path d="M38.7 74h42.6l-2.5 30a4 4 0 0 1-4 4H45.2a4 4 0 0 1-4-4Z" fill={accent} />}
      {!isFrappe && <IceCubes />}
      {variant === 'fruit' && <FruitSlice {...style} />}
      {variant === 'pearl' && <Pearls {...style} />}
      {isFrappe && <path d="M36 36c0-14 10-20 24-20s24 6 24 20Z" fill="#fffaf0" />}
      {isFrappe && <path d="M46 26c8 6 20 6 28 0" stroke={accent} strokeWidth="3" strokeLinecap="round" fill="none" />}
      <rect x="30" y="32" width="60" height="7" rx="3.5" fill="#fff" />
    </>
  );
}

const CakeSlice = ({ style: { liquid, accent } }: { style: DrinkStyle }) => (
  <>
    <path d="M24 58 84 40a14 14 0 0 1 12 14v4Z" fill="#fffaf0" />
    <rect x="24" y="58" width="72" height="34" rx="4" fill={liquid} />
    <rect x="24" y="68" width="72" height="6" fill="#fffaf0" />
    <rect x="24" y="82" width="72" height="5" fill={accent} />
    <circle cx="72" cy="40" r="6" fill="#d64a55" />
  </>
);

export function DrinkIllustration({ name }: { name: string }) {
  const style = getDrinkStyle(name);
  return (
    <svg viewBox="0 0 120 120" role="presentation" width="100%" height="100%" style={{ background: style.background }}>
      {style.variant === 'cake' ? <CakeSlice style={style} /> : <Cup style={style} />}
    </svg>
  );
}
