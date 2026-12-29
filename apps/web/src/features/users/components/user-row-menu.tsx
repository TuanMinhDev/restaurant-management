import { ActionIcon, Menu } from '@mantine/core';
import type { UserSummary } from '@restaurant/shared';
import { IconDotsVertical } from '@tabler/icons-react';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { userApi } from '../api/user.api';
import { userKeys } from '../api/user.keys';

interface UserRowMenuProps {
  user: UserSummary;
  isSelf: boolean;
  onEdit: () => void;
  onResetPassword: () => void;
}

export function UserRowMenu({ user, isSelf, onEdit, onResetPassword }: UserRowMenuProps) {
  const isActive = user.status === 'ACTIVE';
  const updateStatus = useApiMutation({
    mutationFn: () => userApi.updateStatus(user.id, isActive ? 'LOCKED' : 'ACTIVE'),
    invalidateKeys: [userKeys.all],
    successMessage: isActive ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản',
  });
  const lock = () =>
    openConfirmModal({
      title: 'Khóa tài khoản',
      message: `${user.fullName} sẽ bị đăng xuất ngay và không đăng nhập lại được cho đến khi mở khóa.`,
      confirmLabel: 'Khóa tài khoản',
      isDanger: true,
      onConfirm: () => updateStatus.mutate(),
    });
  return (
    <Menu position="bottom-end">
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray" aria-label={`Tùy chọn cho ${user.fullName}`}>
          <IconDotsVertical size={18} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item onClick={onEdit}>Sửa</Menu.Item>
        <Menu.Item onClick={onResetPassword}>Đặt lại mật khẩu</Menu.Item>
        {!isSelf && (
          <Menu.Item color={isActive ? 'red' : undefined} onClick={isActive ? lock : () => updateStatus.mutate()}>
            {isActive ? 'Khóa tài khoản' : 'Mở khóa'}
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
