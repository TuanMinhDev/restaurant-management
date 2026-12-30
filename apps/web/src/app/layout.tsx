import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/notifications/styles.css';
import './globals.css';
import { ColorSchemeScript, mantineHtmlProps } from '@mantine/core';
import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Paytone_One } from 'next/font/google';
import type { CSSProperties, ReactNode } from 'react';
import { BRAND } from '@/config/brand';
import { getBrandImageUrl } from '@/lib/cloudinary';
import { AppProviders } from '@/providers/app-providers';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
});

const paytone = Paytone_One({
  subsets: ['vietnamese', 'latin'],
  weight: '400',
  variable: '--font-paytone',
});

export const viewport: Viewport = { themeColor: BRAND.color };

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s | ${BRAND.name}` },
  description: BRAND.tagline,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const heroUrl = getBrandImageUrl('hero');
  const heroStyle = heroUrl ? ({ '--hero-image': `url(${heroUrl})` } as CSSProperties) : undefined;
  return (
    <html lang="vi" {...mantineHtmlProps} className={`${beVietnam.variable} ${paytone.variable}`}>
      <head>
        <ColorSchemeScript forceColorScheme="light" />
      </head>
      <body style={heroStyle}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
