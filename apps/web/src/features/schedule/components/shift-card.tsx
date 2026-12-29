import { Group, Stack, Text, UnstyledButton } from '@mantine/core';
import type { BoardShift } from '@restaurant/shared';
import { countAssigned, isShort } from '../lib';
import classes from './shift-card.module.css';

interface ShiftCardProps {
  shift: BoardShift;
  onClick: () => void;
}

export function ShiftCard({ shift, onClick }: ShiftCardProps) {
  const { name, startTime, endTime, requirements, assignments, registrations } = shift;
  const pendingCount = registrations.filter(({ status }) => status === 'PENDING').length;
  return (
    <UnstyledButton className={classes.card} data-short={isShort(shift) || undefined} onClick={onClick}>
      <Text size="sm" fw={600}>
        {name}
      </Text>
      <Text size="xs" c="dimmed">
        {startTime} - {endTime}
      </Text>
      <Stack gap={0} mt={6}>
        {requirements.map(({ positionId, positionName, quantity }) => (
          <Group key={positionId} justify="space-between" gap={4} wrap="nowrap">
            <Text size="xs">{positionName}</Text>
            <Text size="xs" fw={600}>
              {countAssigned(shift, positionId)}/{quantity}
            </Text>
          </Group>
        ))}
      </Stack>
      {assignments.length > 0 && (
        <Text size="xs" mt={6}>
          {assignments.map(({ fullName }) => fullName).join(', ')}
        </Text>
      )}
      {pendingCount > 0 && (
        <Text size="xs" c="turmeric.8" fw={600} mt={6}>
          {pendingCount} người đăng ký
        </Text>
      )}
    </UnstyledButton>
  );
}
