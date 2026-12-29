import { ActionIcon, Badge, Button, Divider, Drawer, Group, Stack, Text } from '@mantine/core';
import type { AssignmentInput, BoardEmployee, BoardShift, ScheduleInfo } from '@restaurant/shared';
import { IconEdit, IconTrash, IconX } from '@tabler/icons-react';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatWeekday } from '@/lib/format-date';
import { scheduleApi } from '../api/schedule.api';
import { ShiftAssignForm } from './shift-assign-form';
import { ShiftFormModal } from './shift-form-modal';
import { ShiftRegistrations } from './shift-registrations';

interface ShiftDrawerProps {
  schedule: ScheduleInfo;
  shift: BoardShift;
  employees: BoardEmployee[];
  onClose: () => void;
}

export function ShiftDrawer({ schedule, shift, employees, onClose }: ShiftDrawerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const assign = useWorkforceMutation({ mutationFn: (input: AssignmentInput) => scheduleApi.assign(shift.id, input) });
  const unassign = useWorkforceMutation({ mutationFn: scheduleApi.unassign });
  const remove = useWorkforceMutation({
    mutationFn: () => scheduleApi.deleteShift(shift.id),
    successMessage: 'Đã xóa ca',
    onSuccess: onClose,
  });
  const isPublished = schedule.status === 'PUBLISHED';

  const confirmRemove = () =>
    openConfirmModal({
      title: 'Xóa ca',
      message: `Xóa ${shift.name} ${formatWeekday(shift.date)}? Nhân viên trong ca sẽ bị rút khỏi ca này.`,
      confirmLabel: 'Xóa ca',
      isDanger: true,
      onConfirm: () => remove.mutate(),
    });

  return (
    <Drawer
      opened
      onClose={onClose}
      position="right"
      title={
        <TwoLineText
          title={`${shift.name}, ${formatWeekday(shift.date)}`}
          description={`${shift.startTime} - ${shift.endTime}, nghỉ ${shift.breakMinutes} phút`}
        />
      }
      closeButtonProps={{ 'aria-label': 'Đóng' }}
    >
      <Stack>
        <Group gap="xs">
          <Button variant="default" size="xs" leftSection={<IconEdit size={14} />} onClick={() => setIsEditing(true)}>
            Sửa ca
          </Button>
          <Button variant="light" color="red" size="xs" leftSection={<IconTrash size={14} />} onClick={confirmRemove}>
            Xóa ca
          </Button>
        </Group>
        <Divider label="Đã xếp" labelPosition="left" />
        {shift.assignments.length === 0 && (
          <Text size="sm" c="dimmed">
            Chưa có ai trong ca.
          </Text>
        )}
        {shift.assignments.map(({ id, fullName, positionName, isAcknowledged }) => (
          <Group key={id} justify="space-between" wrap="nowrap">
            <TwoLineText title={fullName} description={positionName} />
            <Group gap="xs" wrap="nowrap">
              {isPublished && (
                <Badge color={isAcknowledged ? 'leaf' : 'gray'}>{isAcknowledged ? 'Đã xem' : 'Chưa xem'}</Badge>
              )}
              <ActionIcon
                variant="subtle"
                color="red"
                aria-label={`Rút ${fullName} khỏi ca`}
                disabled={unassign.isPending}
                onClick={() => unassign.mutate(id)}
              >
                <IconX size={16} />
              </ActionIcon>
            </Group>
          </Group>
        ))}
        <Divider label="Đăng ký ca này" labelPosition="left" />
        <ShiftRegistrations shift={shift} employees={employees} onAssign={assign.mutate} />
        <Divider label="Xếp thêm người" labelPosition="left" />
        <ShiftAssignForm shift={shift} employees={employees} isSubmitting={assign.isPending} onAssign={assign.mutate} />
      </Stack>
      {isEditing && <ShiftFormModal schedule={schedule} shift={shift} onClose={() => setIsEditing(false)} />}
    </Drawer>
  );
}
