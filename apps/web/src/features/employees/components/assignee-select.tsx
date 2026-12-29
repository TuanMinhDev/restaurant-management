import { Select, type SelectProps } from '@mantine/core';
import { useAssignees } from '../hooks/use-employees';
import { toOptions } from '@/lib/to-options';

interface AssigneeSelectProps extends Omit<SelectProps, 'data'> {
  branchId: number;
}

export function AssigneeSelect({ branchId, ...props }: AssigneeSelectProps) {
  const { data: assignees = [] } = useAssignees(branchId);
  return <Select placeholder="Chọn người" searchable data={toOptions(assignees)} {...props} />;
}
