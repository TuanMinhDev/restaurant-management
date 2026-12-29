'use client';

import { Anchor, Text, Title } from '@mantine/core';
import Link from 'next/link';
import { useQueryParams } from '@/hooks/use-route';
import type { ReactNode } from 'react';
import { BrandLink } from '@/components/layout/brand-link';
import { ROUTES } from '@/config/routes';
import { DrinkIllustration } from '@/features/menu/components/drink-illustration';
import classes from './auth-card.module.css';

const DRINKS = ['Trà vải', 'Cà phê sữa đá', 'Trà chanh'];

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
        <Text className={classes.slogan} ff="heading">
          Khát thì ghé tiệm
        </Text>
        <div className={classes.drinks}>
          {DRINKS.map((name) => (
            <div key={name} className={classes.drink}>
              <DrinkIllustration name={name} hasBackground={false} />
            </div>
          ))}
        </div>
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
