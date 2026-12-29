'use client';

import { Anchor, Text, Title } from '@mantine/core';
import Link from 'next/link';
import { useQueryParams } from '@/hooks/use-route';
import type { ReactNode } from 'react';
import { BrandLink } from '@/components/layout/brand-link';
import { ROUTES } from '@/config/routes';
import classes from './auth-card.module.css';

interface AuthCardProps {
  title: string;
  prompt: string;
  linkLabel: string;
  linkHref: string;
  children: ReactNode;
}

export function AuthCard({ title, prompt, linkLabel, linkHref, children }: AuthCardProps) {
  const next = useQueryParams().get('next');
  const href = next ? `${linkHref}?next=${encodeURIComponent(next)}` : linkHref;
  return (
    <div className={classes.page}>
      <div className={classes.poster} aria-hidden>
        <Text className={classes.slogan} ff="heading" fw={700}>
          Khát thì ghé tiệm
        </Text>
      </div>
      <main className={classes.form}>
        <BrandLink href={ROUTES.home} />
        <div>
          <Title order={1} fz={36} mb="lg">
            {title}
          </Title>
          {children}
        </div>
        <Text size="sm">
          {prompt}{' '}
          <Anchor component={Link} href={href} fw={600} size="sm">
            {linkLabel}
          </Anchor>
        </Text>
      </main>
    </div>
  );
}
