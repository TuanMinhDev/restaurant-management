import { Badge, Button, Modal, type MantineColorsTuple, Paper, createTheme } from '@mantine/core';

const leaf: MantineColorsTuple = [
  '#eaf8ef',
  '#d2f0dd',
  '#a6e0bb',
  '#74cd95',
  '#4aba75',
  '#2ea65d',
  '#1f8f4c',
  '#14733b',
  '#0f5a2f',
  '#0a4022',
];

const pea: MantineColorsTuple = [
  '#eef1ff',
  '#dde3ff',
  '#b9c4fb',
  '#93a3f5',
  '#6f83ee',
  '#5169e4',
  '#3a52d4',
  '#2a3fb5',
  '#202f8c',
  '#151f61',
];

const guava: MantineColorsTuple = [
  '#fff0f0',
  '#ffdfe0',
  '#ffc2c5',
  '#ffa3a8',
  '#fb858c',
  '#f0656f',
  '#dc4654',
  '#b93240',
  '#8f2431',
  '#661821',
];

const turmeric: MantineColorsTuple = [
  '#fff7e0',
  '#ffecc7',
  '#fbd78f',
  '#f7c154',
  '#f3ae26',
  '#ec9f0a',
  '#cf8600',
  '#a96c00',
  '#855400',
  '#5f3b00',
];

export const theme = createTheme({
  primaryColor: 'pea',
  primaryShade: 7,
  colors: { pea, guava, leaf, turmeric },
  black: '#1b2140',
  fontFamily: 'var(--font-be-vietnam), system-ui, sans-serif',
  headings: { fontFamily: 'var(--font-paytone), system-ui, sans-serif', fontWeight: '700' },
  radius: { sm: '6px', md: '10px', lg: '18px', xl: '28px' },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    Button: Button.extend({ styles: { label: { fontWeight: 600 } } }),
    Badge: Badge.extend({
      defaultProps: { variant: 'light' },
      styles: { root: { minWidth: 'max-content' }, label: { textTransform: 'none' } },
    }),
    Modal: Modal.extend({
      defaultProps: { centered: true, radius: 'lg', closeButtonProps: { 'aria-label': 'Đóng' } },
      styles: { title: { fontFamily: 'var(--font-paytone)', fontSize: 22, fontWeight: 700, lineHeight: 1.2 } },
    }),
    Paper: Paper.extend({ defaultProps: { withBorder: true, radius: 'lg' } }),
  },
});
