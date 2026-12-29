import { Text } from '@mantine/core';
import { modals } from '@mantine/modals';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  isDanger?: boolean;
  onConfirm: () => void;
}

export const openConfirmModal = ({ title, message, confirmLabel, isDanger, onConfirm }: ConfirmOptions) =>
  modals.openConfirmModal({
    title,
    children: <Text size="sm">{message}</Text>,
    labels: { confirm: confirmLabel, cancel: 'Đóng' },
    confirmProps: { color: isDanger ? 'red' : undefined },
    onConfirm,
  });
