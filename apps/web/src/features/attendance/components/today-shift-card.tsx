import { Alert, Badge, Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { TodayShift } from '@restaurant/shared';
import { useState } from 'react';
import { ReasonModal } from '@/components/ui/reason-modal';
import { AttendanceBadges, formatClock } from '@/features/workforce/components/attendance-badges';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatTime, formatWeekday } from '@/lib/format-date';
import { ApiError } from '@/lib/http-client';
import { notifyError } from '@/lib/notify';
import { type AttendanceAction, attendanceApi } from '../api/attendance.api';

const ACTION_LABELS: Record<AttendanceAction, string> = { CHECK_IN: 'Vào ca', CHECK_OUT: 'Ra ca' };

function getNextAction({ canCheckIn, canCheckOut }: TodayShift): AttendanceAction | null {
  if (canCheckIn) return 'CHECK_IN';
  return canCheckOut ? 'CHECK_OUT' : null;
}

export function TodayShiftCard({ item }: { item: TodayShift }) {
  const { shift, attendance, isNetworkAllowed, hasPendingRequest, checkInOpensAt } = item;
  const [requesting, setRequesting] = useState<AttendanceAction | null>(null);
  const action = getNextAction(item);
  const record = useWorkforceMutation({
    mutationFn: (next: AttendanceAction) => attendanceApi.record(shift.assignmentId, next),
    successMessage: 'Đã ghi nhận giờ công',
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'NETWORK_NOT_ALLOWED') setRequesting(action);
      else notifyError(error);
    },
  });
  const request = useWorkforceMutation({
    mutationFn: ({ kind, reason }: { kind: AttendanceAction; reason: string }) =>
      attendanceApi.createRequest({ kind, reason, assignmentId: shift.assignmentId }),
    successMessage: 'Đã gửi yêu cầu, chờ quản lý duyệt',
    onSuccess: () => setRequesting(null),
  });
  const isWaitingToOpen = !attendance && !action && !hasPendingRequest;

  return (
    <Paper p="lg">
      <Stack>
        <Group justify="space-between" align="flex-start">
          <Stack gap={2}>
            <Title order={2} fz={18}>
              {shift.name}, {shift.startTime} - {shift.endTime}
            </Title>
            <Text size="sm" c="dimmed">
              {formatWeekday(shift.date)}, {shift.positionName}, {shift.branch.name}
            </Text>
          </Stack>
          <Group gap={4}>
            {hasPendingRequest && <Badge color="turmeric">Chờ quản lý duyệt</Badge>}
            {attendance && <AttendanceBadges attendance={attendance} isEnded={false} />}
          </Group>
        </Group>
        <Group gap="xl">
          <Text size="sm">
            Giờ vào: <strong>{formatClock(attendance?.checkInAt)}</strong>
          </Text>
          <Text size="sm">
            Giờ ra: <strong>{formatClock(attendance?.checkOutAt)}</strong>
          </Text>
        </Group>
        {isWaitingToOpen && <Text size="sm">Vào ca được từ {formatTime(checkInOpensAt)}.</Text>}
        {action && !isNetworkAllowed && (
          <Alert color="turmeric">
            Bạn đang không dùng mạng của cửa hàng. Hãy nối wifi quán, hoặc gửi yêu cầu để quản lý duyệt.
          </Alert>
        )}
        {action &&
          (isNetworkAllowed ? (
            <Button size="md" loading={record.isPending} onClick={() => record.mutate(action)}>
              {ACTION_LABELS[action]}
            </Button>
          ) : (
            <Button size="md" variant="light" onClick={() => setRequesting(action)}>
              Gửi yêu cầu {ACTION_LABELS[action].toLowerCase()}
            </Button>
          ))}
      </Stack>
      {requesting && (
        <ReasonModal
          title={`Yêu cầu ${ACTION_LABELS[requesting].toLowerCase()}`}
          description="Hệ thống ghi lại giờ bấm gửi và địa chỉ mạng của bạn để quản lý xem."
          submitLabel="Gửi yêu cầu"
          isSubmitting={request.isPending}
          onSubmit={(reason) => request.mutate({ kind: requesting, reason })}
          onClose={() => setRequesting(null)}
        />
      )}
    </Paper>
  );
}
