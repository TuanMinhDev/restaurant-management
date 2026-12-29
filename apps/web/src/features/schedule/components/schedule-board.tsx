import { Box, Button, Group, ScrollArea, Stack, Text } from '@mantine/core';
import { type ScheduleBoard as BoardData, type ScheduleInfo, getWeekDates } from '@restaurant/shared';
import { IconPlus, IconWand } from '@tabler/icons-react';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { ScheduleStatusBadge } from '@/features/workforce/components/status-badges';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { formatDateTime, formatWeekday } from '@/lib/format-date';
import { notifySuccess } from '@/lib/notify';
import { scheduleApi } from '../api/schedule.api';
import { isShort } from '../lib';
import { OpenRegistrationModal } from './open-registration-modal';
import classes from './schedule-board.module.css';
import { ShiftCard } from './shift-card';
import { ShiftDrawer } from './shift-drawer';
import { ShiftFormModal } from './shift-form-modal';

interface ScheduleBoardProps extends Omit<BoardData, 'schedule'> {
  schedule: ScheduleInfo;
}

export function ScheduleBoard({ schedule, shifts, employees }: ScheduleBoardProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [openModal, setOpenModal] = useState<'shift' | 'registration' | null>(null);
  const publish = useWorkforceMutation({
    mutationFn: () => scheduleApi.publish(schedule.id),
    successMessage: 'Đã công bố lịch',
  });
  const autoAssign = useWorkforceMutation({
    mutationFn: () => scheduleApi.autoAssign(schedule.id),
    onSuccess: ({ assigned, missing }) =>
      notifySuccess(`Đã xếp ${assigned} lượt. ${missing ? `Còn thiếu ${missing} chỗ.` : 'Lịch đã đủ người.'}`),
  });
  const selected = shifts.find(({ id }) => id === selectedId);
  const shortCount = shifts.filter(isShort).length;
  const isPublished = schedule.status === 'PUBLISHED';

  const confirmPublish = () =>
    openConfirmModal({
      title: 'Công bố lịch',
      message: shortCount
        ? `Còn ${shortCount} ca chưa đủ người. Vẫn công bố và báo cho nhân viên?`
        : 'Nhân viên sẽ nhận thông báo và xem được lịch của mình.',
      confirmLabel: 'Công bố',
      onConfirm: () => publish.mutate(),
    });

  return (
    <>
      <Group justify="space-between" mb="md">
        <Group gap="sm">
          <ScheduleStatusBadge status={schedule.status} />
          {schedule.status === 'OPEN' && (
            <Text size="sm">Hạn đăng ký: {formatDateTime(schedule.registrationDeadline)}</Text>
          )}
          {shortCount > 0 && (
            <Text size="sm" c="turmeric.8" fw={600}>
              {shortCount} ca chưa đủ người
            </Text>
          )}
        </Group>
        <Group gap="xs">
          <Button variant="default" leftSection={<IconPlus size={16} />} onClick={() => setOpenModal('shift')}>
            Thêm ca
          </Button>
          {!isPublished && (
            <>
              <Button variant="default" onClick={() => setOpenModal('registration')}>
                {schedule.status === 'OPEN' ? 'Đổi hạn đăng ký' : 'Mở đăng ký'}
              </Button>
              <Button
                variant="light"
                leftSection={<IconWand size={16} />}
                loading={autoAssign.isPending}
                onClick={() => autoAssign.mutate()}
              >
                Tự xếp từ đăng ký
              </Button>
              <Button loading={publish.isPending} onClick={confirmPublish}>
                Công bố lịch
              </Button>
            </>
          )}
        </Group>
      </Group>
      <ScrollArea type="auto">
        <Box className={classes.board}>
          {getWeekDates(schedule.weekStart).map((date) => (
            <Stack key={date} gap="xs">
              <Text size="sm" fw={600}>
                {formatWeekday(date)}
              </Text>
              {shifts
                .filter((shift) => shift.date === date)
                .map((shift) => (
                  <ShiftCard key={shift.id} shift={shift} onClick={() => setSelectedId(shift.id)} />
                ))}
            </Stack>
          ))}
        </Box>
      </ScrollArea>
      {selected && (
        <ShiftDrawer schedule={schedule} shift={selected} employees={employees} onClose={() => setSelectedId(null)} />
      )}
      {openModal === 'shift' && <ShiftFormModal schedule={schedule} shift={null} onClose={() => setOpenModal(null)} />}
      {openModal === 'registration' && <OpenRegistrationModal schedule={schedule} onClose={() => setOpenModal(null)} />}
    </>
  );
}
