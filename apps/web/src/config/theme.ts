import { Badge, Button, Modal, type MantineColorsTuple, Paper, createTheme } from '@mantine/core';

const leaf: MantineColorsTuple = [
  '#edf7f0',
  '#d9ebdf',
  '#b0d6bd',
  '#84c099',
  '#5fad7a',
  '#479f66',
  '#38875a',
  '#226b43',
  '#17573a',
  '#0c3b27',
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
  primaryColor: 'leaf',
  primaryShade: 7,
  colors: { leaf, turmeric },
  fontFamily: 'var(--font-be-vietnam), system-ui, sans-serif',
  headings: { fontFamily: 'var(--font-be-vietnam), system-ui, sans-serif', fontWeight: '700' },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    Button: Button.extend({ styles: { label: { fontWeight: 600 } } }),
    Badge: Badge.extend({
      defaultProps: { variant: 'light' },
      styles: { root: { minWidth: 'max-content' }, label: { textTransform: 'none' } },
    }),
    Modal: Modal.extend({
      defaultProps: { centered: true, closeButtonProps: { 'aria-label': 'Đóng' } },
      styles: { title: { fontWeight: 700 } },
    }),
    Paper: Paper.extend({ defaultProps: { withBorder: true } }),
  },
});
