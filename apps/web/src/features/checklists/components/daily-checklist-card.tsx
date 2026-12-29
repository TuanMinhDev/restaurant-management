import { Badge, Checkbox, Group, Paper, Progress, Stack, Text, Title } from '@mantine/core';
import { CHECKLIST_MOMENT_LABELS, type DailyChecklist } from '@restaurant/shared';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatTime } from '@/lib/format-date';
import { checklistApi } from '../api/checklist.api';

interface DailyChecklistCardProps {
  checklist: DailyChecklist;
  isEditable: boolean;
  canUncheck: (userId: number) => boolean;
}

export function DailyChecklistCard({ checklist, isEditable, canUncheck }: DailyChecklistCardProps) {
  const { name, moment, dueTime, isOverdue, items } = checklist;
  const doneCount = items.filter(({ check }) => check).length;
  const setCheck = useWorkforceMutation({
    mutationFn: ({ id, isChecked }: { id: number; isChecked: boolean }) => checklistApi.setCheck(id, isChecked),
  });
  const pending = setCheck.isPending ? setCheck.variables : null;
  return (
    <Paper p="lg">
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start">
          <Stack gap={2}>
            <Title order={2} fz={17}>
              {name}
            </Title>
            <Text size="xs" c="dimmed">
              {CHECKLIST_MOMENT_LABELS[moment]}
              {dueTime && `, xong trước ${dueTime}`}
            </Text>
          </Stack>
          {isOverdue ? (
            <Badge color="red">Trễ hạn</Badge>
          ) : (
            <Badge color={doneCount === items.length ? 'leaf' : 'gray'}>
              {doneCount}/{items.length}
            </Badge>
          )}
        </Group>
        <Progress value={(doneCount / items.length) * 100} size="sm" aria-label={`Tiến độ ${name}`} />
        {items.map(({ id, label, check }) => (
          <Checkbox
            key={id}
            label={label}
            description={check && `${check.fullName}, ${formatTime(check.checkedAt)}`}
            checked={pending?.id === id ? pending.isChecked : check !== null}
            disabled={!isEditable || setCheck.isPending || (check !== null && !canUncheck(check.userId))}
            onChange={(event) => setCheck.mutate({ id, isChecked: event.currentTarget.checked })}
          />
        ))}
      </Stack>
    </Paper>
  );
}
