import { Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';

interface DetailFieldProps {
  label: string;
  value: ReactNode;
}

export function DetailField({ label, value }: DetailFieldProps) {
  return (
    <Stack gap={0}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text component="div" size="sm">
        {value || 'Không có'}
      </Text>
    </Stack>
  );
}
