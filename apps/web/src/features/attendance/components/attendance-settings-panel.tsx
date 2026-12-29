import { ActionIcon, Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { AttendanceSettings } from '@restaurant/shared';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { attendanceApi } from '../api/attendance.api';
import { useAttendanceSettings } from '../hooks/use-attendance';
import { NetworkFormModal } from './network-form-modal';
import { PolicyForm } from './policy-form';

type Network = AttendanceSettings['networks'][number];

export function AttendanceSettingsPanel({ branchId }: { branchId: number }) {
  const query = useAttendanceSettings(branchId);
  const [isAdding, setIsAdding] = useState(false);
  const remove = useWorkforceMutation({ mutationFn: attendanceApi.removeNetwork, successMessage: 'Đã xóa mạng' });
  const columns: Column<Network>[] = [
    { header: 'Tên mạng', render: ({ label }) => label },
    { header: 'Địa chỉ IP', render: ({ address }) => address },
    {
      header: '',
      align: 'right',
      render: ({ id, label }) => (
        <ActionIcon
          variant="subtle"
          color="red"
          aria-label={`Xóa ${label}`}
          onClick={() =>
            openConfirmModal({
              title: 'Xóa mạng',
              message: `Nhân viên dùng "${label}" sẽ không tự vào ca được nữa.`,
              confirmLabel: 'Xóa',
              isDanger: true,
              onConfirm: () => remove.mutate(id),
            })
          }
        >
          <IconTrash size={16} />
        </ActionIcon>
      ),
    },
  ];
  return (
    <QueryState query={query}>
      {({ currentIp, networks, ...policy }) => (
        <Stack maw={760}>
          <Paper>
            <Group justify="space-between" p="lg">
              <Stack gap={2}>
                <Title order={2} fz={16}>
                  Mạng của cửa hàng
                </Title>
                <Text size="sm" c="dimmed">
                  Bấm vào ca từ các mạng này thì được ghi nhận ngay. Bạn đang dùng: {currentIp ?? 'không rõ'}
                </Text>
              </Stack>
              <Button leftSection={<IconPlus size={16} />} onClick={() => setIsAdding(true)}>
                Thêm mạng
              </Button>
            </Group>
            <DataRows
              rows={networks}
              columns={columns}
              getRowId={({ id }) => id}
              emptyText="Chưa có mạng nào, mọi lần vào ca đều phải chờ duyệt"
              minWidth={360}
            />
          </Paper>
          <PolicyForm branchId={branchId} policy={policy} />
          {isAdding && (
            <NetworkFormModal branchId={branchId} currentIp={currentIp} onClose={() => setIsAdding(false)} />
          )}
        </Stack>
      )}
    </QueryState>
  );
}
