'use client';

import { Anchor, Center, Paper, Stack, Text, Title } from '@mantine/core';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { BrandLink } from '@/components/layout/brand-link';
import { ROUTES } from '@/config/routes';

interface AuthCardProps {
  title: string;
  prompt: string;
  linkLabel: string;
  linkHref: string;
  children: ReactNode;
}

export function AuthCard({ title, prompt, linkLabel, linkHref, children }: AuthCardProps) {
  const next = useSearchParams().get('next');
  const href = next ? `${linkHref}?next=${encodeURIComponent(next)}` : linkHref;
  return (
    <Center mih="100dvh" p="md">
      <Stack w="100%" maw={400}>
        <BrandLink href={ROUTES.home} />
        <Paper p="xl">
          <Title order={1} fz={24} mb="lg">
            {title}
          </Title>
          {children}
        </Paper>
        <Text size="sm" ta="center">
          {prompt}{' '}
          <Anchor component={Link} href={href} fw={600} size="sm">
            {linkLabel}
          </Anchor>
        </Text>
      </Stack>
    </Center>
  );
}
