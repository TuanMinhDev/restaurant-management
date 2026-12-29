import { ActionIcon, Badge, Box, Button, Group, Menu, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { KitchenItem } from '@restaurant/shared';
import { IconCheck, IconDotsVertical } from '@tabler/icons-react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { ReasonModal } from '@/components/ui/reason-modal';
import { useSetAvailability } from '@/features/menu/hooks/use-menu';
import { useRemakeItem, useUpdateItemStatus } from '../hooks/use-kitchen';
import classes from './kitchen-item-row.module.css';

interface KitchenItemRowProps {
  item: KitchenItem;
  branchId: number;
}

function ItemAction({ item }: { item: KitchenItem }) {
  const update = useUpdateItemStatus();
  if (item.status === 'DONE') {
    return (
      <Badge leftSection={<IconCheck size={12} />} size="lg">
        Xong
      </Badge>
    );
  }
  const isQueued = item.status === 'QUEUED';
  return (
    <Button
      variant={isQueued ? 'default' : 'filled'}
      loading={update.isPending}
      onClick={() => update.mutate({ itemId: item.id, status: isQueued ? 'COOKING' : 'DONE' })}
    >
      {isQueued ? 'Bắt đầu' : 'Xong món'}
    </Button>
  );
}

export function KitchenItemRow({ item, branchId }: KitchenItemRowProps) {
  const [isRemaking, { open, close }] = useDisclosure();
  const remake = useRemakeItem(item.id, close);
  const setAvailability = useSetAvailability(branchId);

  return (
    <Box className={classes.row} data-status={item.status}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
        <Box miw={0}>
          <Text fw={700} fz={17} lh={1.3}>
            {item.quantity} × {item.productName}
          </Text>
          {item.options.length > 0 && <Text size="sm">{item.options.join(', ')}</Text>}
          {item.note && (
            <Text size="sm" fw={600} c="red.8">
              {item.note}
            </Text>
          )}
          {item.remakeReason && (
            <Text size="xs" c="dimmed">
              Làm lại lần {item.remakeCount}: {item.remakeReason}
            </Text>
          )}
          {item.preparedBy && item.status !== 'QUEUED' && (
            <Text size="xs" c="dimmed">
              {item.preparedBy}
            </Text>
          )}
        </Box>
        <Group gap={4} wrap="nowrap">
          <ItemAction item={item} />
          <Menu position="bottom-end">
            <Menu.Target>
              <ActionIcon variant="subtle" color="gray" size="lg" aria-label={`Tùy chọn cho ${item.productName}`}>
                <IconDotsVertical size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              {item.status !== 'QUEUED' && <Menu.Item onClick={open}>Làm lại món</Menu.Item>}
              <Menu.Item
                onClick={() =>
                  openConfirmModal({
                    title: 'Báo hết món',
                    message: `Khách sẽ không đặt được "${item.productName}" tại chi nhánh này cho đến khi bật lại.`,
                    confirmLabel: 'Báo hết món',
                    onConfirm: () => setAvailability.mutate({ productId: item.productId, isAvailable: false }),
                  })
                }
              >
                Báo hết món
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>
      {isRemaking && (
        <ReasonModal
          title={`Làm lại ${item.productName}`}
          submitLabel="Làm lại"
          isSubmitting={remake.isPending}
          onSubmit={remake.mutate}
          onClose={close}
        />
      )}
    </Box>
  );
}
