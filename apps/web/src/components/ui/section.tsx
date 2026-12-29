import { Group, Paper, Title } from '@mantine/core';
import type { ReactNode } from 'react';

interface SectionProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function Section({ title, actions, children }: SectionProps) {
  return (
    <Paper p="md" h="100%">
      <Group justify="space-between" mb="sm">
        <Title order={2} fz={20}>
          {title}
        </Title>
        {actions}
      </Group>
      {children}
    </Paper>
  );
}
