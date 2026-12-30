'use client';

import { Box, Button, Menu, Text } from '@mantine/core';
import type { CurrentUser } from '@restaurant/shared';
import {
  IconArmchair,
  IconChevronDown,
  IconGift,
  IconHeart,
  IconLayoutDashboard,
  IconLogout,
  IconReceipt,
  IconUser,
} from '@tabler/icons-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { useLogout } from '../hooks/use-auth';
import { isStaff } from '../lib';

const ICON_SIZE = 16;

export function UserMenu({ user }: { user: CurrentUser }) {
  const router = useRouter();
  const logout = useLogout(() => router.replace(ROUTES.login));
  return (
    <Menu position="bottom-end" width={210}>
      <Menu.Target>
        <Button
          variant="subtle"
          color="dark"
          px="xs"
          aria-label={`Tài khoản ${user.fullName}`}
          rightSection={<IconChevronDown size={14} />}
        >
          <Box hiddenFrom="xs" display="flex">
            <IconUser size={20} />
          </Box>
          <Text inherit truncate lh={1.6} maw={220} visibleFrom="xs">
            {user.fullName}
          </Text>
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {isStaff(user) && (
          <Menu.Item component={Link} href={ROUTES.dashboard} leftSection={<IconLayoutDashboard size={ICON_SIZE} />}>
            Trang vận hành
          </Menu.Item>
        )}
        <Menu.Item component={Link} href={ROUTES.orders} leftSection={<IconReceipt size={ICON_SIZE} />}>
          Đơn của tôi
        </Menu.Item>
        <Menu.Item component={Link} href={ROUTES.reservations} leftSection={<IconArmchair size={ICON_SIZE} />}>
          Đặt bàn
        </Menu.Item>
        <Menu.Item component={Link} href={ROUTES.rewards} leftSection={<IconGift size={ICON_SIZE} />}>
          Điểm và ưu đãi
        </Menu.Item>
        <Menu.Item component={Link} href={ROUTES.favorites} leftSection={<IconHeart size={ICON_SIZE} />}>
          Món yêu thích
        </Menu.Item>
        <Menu.Item component={Link} href={ROUTES.account} leftSection={<IconUser size={ICON_SIZE} />}>
          Tài khoản
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item leftSection={<IconLogout size={ICON_SIZE} />} onClick={() => logout.mutate()}>
          Đăng xuất
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
