import { ActionIcon, Button, Group, Text } from '@mantine/core';
import { addDays, getWeekStart } from '@restaurant/shared';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { formatShortDay } from '@/lib/format-date';

const DAYS_PER_WEEK = 7;

interface WeekNavigatorProps {
  weekStart: string;
  onChange: (weekStart: string) => void;
}

export function WeekNavigator({ weekStart, onChange }: WeekNavigatorProps) {
  const currentWeek = getWeekStart();
  return (
    <Group gap="xs" wrap="nowrap">
      <ActionIcon
        variant="default"
        size="lg"
        aria-label="Tuần trước"
        onClick={() => onChange(addDays(weekStart, -DAYS_PER_WEEK))}
      >
        <IconChevronLeft size={18} />
      </ActionIcon>
      <Text fw={600} size="sm" miw={110} ta="center">
        {formatShortDay(weekStart)} - {formatShortDay(addDays(weekStart, DAYS_PER_WEEK - 1))}
      </Text>
      <ActionIcon
        variant="default"
        size="lg"
        aria-label="Tuần sau"
        onClick={() => onChange(addDays(weekStart, DAYS_PER_WEEK))}
      >
        <IconChevronRight size={18} />
      </ActionIcon>
      {weekStart !== currentWeek && (
        <Button variant="subtle" size="compact-sm" onClick={() => onChange(currentWeek)}>
          Tuần này
        </Button>
      )}
    </Group>
  );
}
