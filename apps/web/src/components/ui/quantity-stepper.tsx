import { ActionIcon, Group, Text } from '@mantine/core';
import { IconMinus, IconPlus } from '@tabler/icons-react';

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  size?: 'md' | 'lg';
  onChange: (value: number) => void;
}

export function QuantityStepper({ value, min = 1, max = 50, size = 'md', onChange }: QuantityStepperProps) {
  return (
    <Group gap={4} wrap="nowrap">
      <ActionIcon
        variant="default"
        size={size}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        aria-label="Giảm số lượng"
      >
        <IconMinus size={14} />
      </ActionIcon>
      <Text w={28} ta="center" fw={600} size="sm" aria-live="polite">
        {value}
      </Text>
      <ActionIcon
        variant="default"
        size={size}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label="Tăng số lượng"
      >
        <IconPlus size={14} />
      </ActionIcon>
    </Group>
  );
}
