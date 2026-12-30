import {
  Badge,
  Button,
  Modal,
  SegmentedControl,
  Tabs,
  type MantineColorsTuple,
  Paper,
  createTheme,
} from '@mantine/core';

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

const brand: MantineColorsTuple = [
  '#e8f5fc',
  '#cfe9f7',
  '#a2d4ee',
  '#70bde3',
  '#45a8d8',
  '#2195cb',
  '#0a78ad',
  '#08628e',
  '#064c6f',
  '#043650',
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
  primaryColor: 'brand',
  primaryShade: 6,
  colors: { brand, guava, leaf, turmeric },
  black: '#17283a',
  fontFamily: 'var(--font-be-vietnam), system-ui, sans-serif',
  headings: { fontFamily: 'var(--font-be-vietnam), system-ui, sans-serif', fontWeight: '700' },
  radius: { sm: '8px', md: '12px', lg: '20px', xl: '32px' },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    Button: Button.extend({
      defaultProps: { radius: 'xl' },
      styles: { label: { fontWeight: 600 } },
    }),
    Tabs: Tabs.extend({ defaultProps: { variant: 'pills', radius: 'xl' } }),
    SegmentedControl: SegmentedControl.extend({ defaultProps: { radius: 'xl' } }),
    Badge: Badge.extend({
      defaultProps: { variant: 'light' },
      styles: { root: { minWidth: 'max-content' }, label: { fontSize: 12, textTransform: 'none' } },
    }),
    Modal: Modal.extend({
      defaultProps: { centered: true, radius: 'lg', closeButtonProps: { 'aria-label': 'Đóng' } },
      styles: { title: { fontSize: 20, fontWeight: 700, lineHeight: 1.2 } },
    }),
    Paper: Paper.extend({
      defaultProps: { withBorder: true, radius: 'lg' },
      styles: { root: { boxShadow: 'var(--app-shadow)' } },
    }),
  },
});
