import { ActionIcon, CopyButton, Group, Paper, Stack, Text } from '@mantine/core';
import { type OrderDetail, formatCurrency } from '@restaurant/shared';
import { IconCheck, IconCopy } from '@tabler/icons-react';

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Group gap={4} wrap="nowrap">
        <Text size="sm" fw={600} ta="right">
          {value}
        </Text>
        <CopyButton value={value}>
          {({ copied, copy }) => (
            <ActionIcon variant="subtle" onClick={copy} aria-label={`Sao chép ${label.toLowerCase()}`}>
              {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
            </ActionIcon>
          )}
        </CopyButton>
      </Group>
    </Group>
  );
}

export function BankTransferInfo({ order }: { order: OrderDetail }) {
  const { bankAccount, code, total } = order;
  const isWaiting =
    order.paymentMethod === 'BANK_TRANSFER' && order.paymentStatus === 'UNPAID' && order.status !== 'CANCELLED';
  if (!isWaiting || !bankAccount) return null;
  return (
    <Paper p="md" bg="turmeric.0">
      <Stack gap="xs">
        <Text fw={600}>Chuyển khoản {formatCurrency(total)}</Text>
        <CopyRow label="Ngân hàng" value={bankAccount.bankName} />
        <CopyRow label="Số tài khoản" value={bankAccount.accountNumber} />
        <CopyRow label="Chủ tài khoản" value={bankAccount.accountName} />
        <CopyRow label="Nội dung" value={code} />
        <Text size="xs" c="dimmed">
          Nhân viên sẽ xác nhận sau khi nhận được tiền.
        </Text>
      </Stack>
    </Paper>
  );
}
