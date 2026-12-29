type DrinkVariant = 'iced' | 'pearl' | 'fruit' | 'layered' | 'frappe' | 'cake';

export interface DrinkStyle {
  variant: DrinkVariant;
  liquid: string;
  accent: string;
  background: string;
}

const STYLES: [keywords: string[], style: DrinkStyle][] = [
  [['bánh'], { variant: 'cake', liquid: '#c98f54', accent: '#6b3f1f', background: '#f8efe4' }],
  [['matcha đá xay'], { variant: 'frappe', liquid: '#9dbb6d', accent: '#6c8f3d', background: '#eef4e2' }],
  [['đá xay'], { variant: 'frappe', liquid: '#a98468', accent: '#4a3123', background: '#f3ece6' }],
  [['matcha'], { variant: 'layered', liquid: '#8fae5b', accent: '#f4efe0', background: '#eef4e2' }],
  [['đường đen'], { variant: 'pearl', liquid: '#f1e3cf', accent: '#5a3317', background: '#f6ede2' }],
  [['ô long'], { variant: 'iced', liquid: '#c9955f', accent: '#e2bf95', background: '#f7eee2' }],
  [['trà sữa'], { variant: 'pearl', liquid: '#d3a679', accent: '#3b2417', background: '#f7eee2' }],
  [['muối', 'bạc xỉu', 'latte'], { variant: 'layered', liquid: '#7a4d2e', accent: '#f0dfc8', background: '#f3ebe3' }],
  [['cà phê'], { variant: 'iced', liquid: '#5b3520', accent: '#86583a', background: '#f3ebe3' }],
  [['dâu', 'dưa hấu'], { variant: 'fruit', liquid: '#ea7c7c', accent: '#d64a55', background: '#fdeeee' }],
  [['sinh tố bơ'], { variant: 'iced', liquid: '#c3d08a', accent: '#97ab52', background: '#f1f5e2' }],
  [['vải'], { variant: 'fruit', liquid: '#f1cdbf', accent: '#e59a8c', background: '#fdf1ec' }],
  [['chanh'], { variant: 'fruit', liquid: '#e9e08c', accent: '#a9bd3e', background: '#f8f7df' }],
  [['đào', 'cam', 'xoài'], { variant: 'fruit', liquid: '#f3ad4d', accent: '#e8842c', background: '#fdf3e0' }],
];

const DEFAULT_STYLE: DrinkStyle = { variant: 'iced', liquid: '#c98a4b', accent: '#e0b27c', background: '#f7eee2' };

export function getDrinkStyle(name: string) {
  const text = name.normalize('NFC').toLowerCase();
  return STYLES.find(([keywords]) => keywords.some((keyword) => text.includes(keyword)))?.[1] ?? DEFAULT_STYLE;
}
