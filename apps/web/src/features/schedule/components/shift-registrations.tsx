import { Button, Group, Menu, Stack, Text } from '@mantine/core';
import type { AssignmentInput, BoardEmployee, BoardRegistration, BoardShift } from '@restaurant/shared';
import { TwoLineText } from '@/components/ui/two-line-text';
import { RegistrationStatusBadge } from '@/features/workforce/components/status-badges';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { scheduleApi } from '../api/schedule.api';
import { countAssigned, getEmployeeWarnings } from '../lib';

interface ShiftRegistrationsProps {
  shift: BoardShift;
  employees: BoardEmployee[];
  onAssign: (input: AssignmentInput) => void;
}

function pickPosition(shift: BoardShift, positionIds: number[]) {
  const matching = shift.requirements.filter(({ positionId }) => positionIds.includes(positionId));
  const missing = matching.find(({ positionId, quantity }) => countAssigned(shift, positionId) < quantity);
  return (missing ?? matching[0])?.positionId ?? positionIds[0];
}

export function ShiftRegistrations({ shift, employees, onAssign }: ShiftRegistrationsProps) {
  const review = useWorkforceMutation({
    mutationFn: ({ userId, status }: Pick<BoardRegistration, 'userId' | 'status'>) =>
      scheduleApi.reviewRegistration(shift.id, userId, status),
  });
  const waiting = shift.registrations.filter(({ status }) => status !== 'ASSIGNED');
  if (waiting.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        Không có ai đang chờ xếp.
      </Text>
    );
  }
  return (
    <Stack gap="sm">
      {waiting.map(({ userId, fullName, status, note }) => {
        const employee = employees.find(({ id }) => id === userId);
        const positionId = employee && pickPosition(shift, employee.positionIds);
        const warnings = employee ? getEmployeeWarnings(employee, shift) : [];
        return (
          <Group key={userId} justify="space-between" wrap="nowrap">
            <TwoLineText title={fullName} description={[note, ...warnings].filter(Boolean).join(', ')} />
            <Group gap="xs" wrap="nowrap">
              <Menu position="bottom-end">
                <Menu.Target>
                  <Button variant="transparent" p={0} aria-label={`Đổi trạng thái đăng ký của ${fullName}`}>
                    <RegistrationStatusBadge status={status} />
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item onClick={() => review.mutate({ userId, status: 'PENDING' })}>Chờ xếp</Menu.Item>
                  <Menu.Item onClick={() => review.mutate({ userId, status: 'STANDBY' })}>Để dự phòng</Menu.Item>
                  <Menu.Item onClick={() => review.mutate({ userId, status: 'REJECTED' })}>Không xếp</Menu.Item>
                </Menu.Dropdown>
              </Menu>
              <Button size="xs" disabled={!positionId} onClick={() => positionId && onAssign({ userId, positionId })}>
                Xếp
              </Button>
            </Group>
          </Group>
        );
      })}
    </Stack>
  );
}
