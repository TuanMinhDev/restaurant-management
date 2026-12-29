import { Anchor } from '@mantine/core';
import Link from 'next/link';
import { BRAND } from '@/config/brand';

interface BrandLinkProps {
  href: string;
  c?: string;
}

export function BrandLink({ href, c = 'leaf.8' }: BrandLinkProps) {
  return (
    <Anchor component={Link} href={href} c={c} fw={800} fz={22} underline="never" lts={-0.6}>
      {BRAND.name}
    </Anchor>
  );
}
