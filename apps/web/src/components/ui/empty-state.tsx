import { Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { Mascot } from '@/components/brand/mascot';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  picture?: ReactNode;
}

export function EmptyState({ title, description, action, picture = <Mascot size={88} /> }: EmptyStateProps) {
  return (
    <Stack align="center" gap="xs" py={48} px="md" ta="center">
      {picture}
      <Text ff="heading" fw={700} fz={18}>
        {title}
      </Text>
      {description && (
        <Text c="dimmed" size="sm" maw={420}>
          {description}
        </Text>
      )}
      {action}
    </Stack>
  );
}
