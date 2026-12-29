import { Badge, Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { CustomerAddress } from '@restaurant/shared';
import { useState } from 'react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { addressApi } from '../api/address.api';
import { addressKeys } from '../api/address.keys';
import { useAddresses } from '../hooks/use-addresses';
import { AddressFormModal } from './address-form-modal';

export function AddressPanel() {
  const query = useAddresses();
  const [editing, setEditing] = useState<CustomerAddress | 'new' | null>(null);
  const remove = useApiMutation({
    mutationFn: addressApi.remove,
    invalidateKeys: [addressKeys.all],
    successMessage: 'Đã xóa địa chỉ',
  });
  return (
    <Paper p="md">
      <Group justify="space-between" mb="sm">
        <Title order={2} fz={18}>
          Địa chỉ giao hàng
        </Title>
        <Button size="xs" variant="light" onClick={() => setEditing('new')}>
          Thêm địa chỉ
        </Button>
      </Group>
      <QueryState query={query}>
        {(addresses) =>
          addresses.length === 0 ? (
            <EmptyState title="Chưa lưu địa chỉ nào" />
          ) : (
            <Stack>
              {addresses.map((address) => (
                <Group key={address.id} justify="space-between" align="flex-start" wrap="nowrap">
                  <Stack gap={0}>
                    <Group gap="xs">
                      <Text fw={600} size="sm">
                        {address.label}
                      </Text>
                      {address.isDefault && <Badge size="sm">Mặc định</Badge>}
                    </Group>
                    <Text size="sm">{address.address}</Text>
                    <Text size="xs" c="dimmed">
                      {address.recipientName} · {address.phone}
                    </Text>
                  </Stack>
                  <Group gap={0} wrap="nowrap">
                    <Button size="compact-sm" variant="subtle" onClick={() => setEditing(address)}>
                      Sửa
                    </Button>
                    <Button
                      size="compact-sm"
                      variant="subtle"
                      color="red"
                      onClick={() =>
                        openConfirmModal({
                          title: 'Xóa địa chỉ',
                          message: `Xóa địa chỉ "${address.label}"?`,
                          confirmLabel: 'Xóa',
                          isDanger: true,
                          onConfirm: () => remove.mutate(address.id),
                        })
                      }
                    >
                      Xóa
                    </Button>
                  </Group>
                </Group>
              ))}
            </Stack>
          )
        }
      </QueryState>
      {editing && <AddressFormModal address={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </Paper>
  );
}
