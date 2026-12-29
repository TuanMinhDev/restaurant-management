import { Anchor, Group } from '@mantine/core';
import Link from 'next/link';
import { BRAND } from '@/config/brand';
import { BrandMark } from './brand-mark';

interface BrandLinkProps {
  href: string;
  c?: string;
  isCompact?: boolean;
}

export function BrandLink({ href, c = 'brand.8', isCompact }: BrandLinkProps) {
  return (
    <Anchor component={Link} href={href} c={c} underline="never" aria-label={BRAND.name}>
      <Group
        component="span"
        gap={10}
        wrap="nowrap"
        ff="var(--font-paytone)"
        fw={800}
        fz={24}
        lh={1}
        style={{ whiteSpace: 'nowrap' }}
      >
        <BrandMark />
        {!isCompact && BRAND.name}
      </Group>
    </Anchor>
  );
}
