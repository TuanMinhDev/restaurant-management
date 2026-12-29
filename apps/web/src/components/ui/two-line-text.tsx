import { Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';

interface TwoLineTextProps {
  title: ReactNode;
  description?: ReactNode;
}

export function TwoLineText({ title, description }: TwoLineTextProps) {
  return (
    <Stack gap={0}>
      <Text component="div" size="sm" fw={600}>
        {title}
      </Text>
      {description && (
        <Text component="div" size="xs" c="dimmed">
          {description}
        </Text>
      )}
    </Stack>
  );
}
