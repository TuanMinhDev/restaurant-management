import { Badge } from '@mantine/core';

export function createStatusBadge<Status extends string>(
  labels: Record<Status, string>,
  colors: Record<Status, string>,
) {
  return function StatusBadge({ status }: { status: Status }) {
    return <Badge color={colors[status]}>{labels[status]}</Badge>;
  };
}
