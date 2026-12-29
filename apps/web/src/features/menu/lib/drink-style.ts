type DrinkVariant = 'iced' | 'pearl' | 'fruit' | 'layered' | 'frappe' | 'cake' | 'croissant';

export interface DrinkStyle {
  variant: DrinkVariant;
  liquid: string;
  accent: string;
  straw: string;
  background: string;
}

const PEA = '#3a52d4';
const GUAVA = '#fb7f88';
const MANGO = '#ffb01f';
const LIME = '#7fae2e';

const STYLES: [keywords: string[], style: DrinkStyle][] = [
  [['croissant'], { variant: 'croissant', liquid: '#eda84a', accent: '#c97a24', straw: PEA, background: '#d5dcff' }],
  [['bánh'], { variant: 'cake', liquid: '#e2a765', accent: '#7a4524', straw: '#e8434f', background: '#ffd3d4' }],
  [['matcha đá xay'], { variant: 'frappe', liquid: '#9cc05a', accent: '#6c9430', straw: GUAVA, background: '#dcecb2' }],
  [['đá xay'], { variant: 'frappe', liquid: '#a9785a', accent: '#5b3520', straw: PEA, background: '#ffd9c2' }],
  [['matcha'], { variant: 'layered', liquid: '#8dbb45', accent: '#fdf7e6', straw: GUAVA, background: '#dcecb2' }],
  [['đường đen'], { variant: 'pearl', liquid: '#f6e4c8', accent: '#4f2a14', straw: '#7a4524', background: '#f7c795' }],
  [['ô long'], { variant: 'iced', liquid: '#d98f45', accent: '#e2bf95', straw: PEA, background: '#ffe2a6' }],
  [['trà sữa'], { variant: 'pearl', liquid: '#dca775', accent: '#35201a', straw: PEA, background: '#ffd98f' }],
  [
    ['muối', 'bạc xỉu', 'latte'],
    { variant: 'layered', liquid: '#7b4a2b', accent: '#f8e6cc', straw: MANGO, background: '#d5dcff' },
  ],
  [['cà phê'], { variant: 'iced', liquid: '#6a3d22', accent: '#86583a', straw: GUAVA, background: '#d5dcff' }],
  [['dâu', 'dưa hấu'], { variant: 'fruit', liquid: '#f9747b', accent: '#e8434f', straw: LIME, background: '#ffd3d4' }],
  [['sinh tố bơ'], { variant: 'iced', liquid: '#bfd46f', accent: '#97ab52', straw: MANGO, background: '#e6f0b4' }],
  [['vải'], { variant: 'fruit', liquid: '#ffc4b8', accent: '#f58a86', straw: PEA, background: '#ffe0dc' }],
  [['chanh'], { variant: 'fruit', liquid: '#efe56b', accent: '#9cc22f', straw: LIME, background: '#f3f3a4' }],
  [
    ['đào', 'cam', 'xoài'],
    { variant: 'fruit', liquid: '#ffb547', accent: '#f98a1f', straw: GUAVA, background: '#ffe2a6' },
  ],
];

const DEFAULT_STYLE: DrinkStyle = {
  variant: 'iced',
  liquid: '#d98f45',
  accent: '#e0b27c',
  straw: PEA,
  background: '#ffe2a6',
};

export function getDrinkStyle(name: string) {
  const text = name.normalize('NFC').toLowerCase();
  return STYLES.find(([keywords]) => keywords.some((keyword) => text.includes(keyword)))?.[1] ?? DEFAULT_STYLE;
}
