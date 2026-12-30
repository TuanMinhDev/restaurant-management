import { Group, Paper, Text, ThemeIcon } from '@mantine/core';
import type { ReactNode } from 'react';
import classes from './stat-card.module.css';

interface StatCardProps {
  label: string;
  value: string;
  description?: string;
  icon?: ReactNode;
  color?: string;
}

export function StatCard({ label, value, description, icon, color = 'brand' }: StatCardProps) {
  return (
    <Paper p="md" className={classes.card}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
        <Text size="sm" c="dimmed">
          {label}
        </Text>
        {icon && (
          <ThemeIcon variant="light" color={color} size={38} radius="md" visibleFrom="xs">
            {icon}
          </ThemeIcon>
        )}
      </Group>
      <Text className={classes.value} ff="heading" fw={700} lh={1.2} mt={4}>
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
