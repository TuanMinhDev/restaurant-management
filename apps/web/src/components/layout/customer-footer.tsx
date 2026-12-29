'use client';

import { Anchor, Container, Group, Text } from '@mantine/core';
import Link from 'next/link';
import { BRAND } from '@/config/brand';
import { ROUTES } from '@/config/routes';

export function CustomerFooter() {
  return (
    <Container component="footer" size="xl" pt="xl" pb={96}>
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          {BRAND.name}. {BRAND.tagline}.
        </Text>
        <Anchor component={Link} href={ROUTES.photoCredits} size="sm" c="dimmed">
          Nguồn ảnh
        </Anchor>
      </Group>
    </Container>
  );
}
