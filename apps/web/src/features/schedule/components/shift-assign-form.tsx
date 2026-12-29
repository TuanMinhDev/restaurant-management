import { Alert, Button, Group, Select, Stack } from '@mantine/core';
import type { AssignmentInput, BoardEmployee, BoardShift } from '@restaurant/shared';
import { useState } from 'react';
import { usePositions } from '@/features/employees/hooks/use-employees';
import { toOptions } from '@/lib/to-options';
import { getEmployeeWarnings } from '../lib';

interface ShiftAssignFormProps {
  shift: BoardShift;
  employees: BoardEmployee[];
  isSubmitting: boolean;
  onAssign: (input: AssignmentInput) => void;
}

export function ShiftAssignForm({ shift, employees, isSubmitting, onAssign }: ShiftAssignFormProps) {
  const { data: positions = [] } = usePositions();
  const [positionId, setPositionId] = useState<string | null>(
    shift.requirements[0] ? String(shift.requirements[0].positionId) : null,
  );
  const [userId, setUserId] = useState<string | null>(null);
  const assignedIds = shift.assignments.map((assignment) => assignment.userId);
  const candidates = employees.filter(
    ({ id, positionIds }) => positionIds.includes(Number(positionId)) && !assignedIds.includes(id),
  );
  const selected = candidates.find(({ id }) => String(id) === userId);
  const warnings = selected ? getEmployeeWarnings(selected, shift) : [];
  return (
    <Stack gap="xs">
      <Group gap="xs" align="flex-end" wrap="nowrap">
        <Select
          label="Vị trí"
          data={toOptions(positions.filter(({ isActive }) => isActive))}
          value={positionId}
          onChange={(value) => {
            setPositionId(value);
            setUserId(null);
          }}
          allowDeselect={false}
          flex={1}
        />
        <Select
          label="Nhân viên"
          placeholder={candidates.length ? 'Chọn' : 'Không có ai phù hợp'}
          data={candidates.map(({ id, fullName }) => ({ value: String(id), label: fullName }))}
          value={selected ? userId : null}
          onChange={setUserId}
          disabled={candidates.length === 0}
          searchable
          flex={1}
        />
      </Group>
      {selected && warnings.length > 0 && (
        <Alert color="turmeric" p="xs">
          {selected.fullName} {warnings.join(', ')}
        </Alert>
      )}
      <Button
        disabled={!selected || !positionId}
        loading={isSubmitting}
        onClick={() => onAssign({ userId: Number(userId), positionId: Number(positionId) })}
      >
        Xếp vào ca
      </Button>
    </Stack>
  );
}
