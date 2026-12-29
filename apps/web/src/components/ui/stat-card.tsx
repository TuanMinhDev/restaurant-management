import { Paper, Text } from '@mantine/core';

interface StatCardProps {
  label: string;
  value: string;
  description?: string;
}

export function StatCard({ label, value, description }: StatCardProps) {
  return (
    <Paper p="md">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text ff="heading" fz={{ base: 19, sm: 27 }} fw={700} lh={1.2} c="pea.8" mt={4}>
        {value}
      </Text>
      {description && (
        <Text size="xs" c="dimmed" mt={2}>
          {description}
        </Text>
      )}
    </Paper>
  );
}
