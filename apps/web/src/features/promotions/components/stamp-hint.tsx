'use client';

import { Group, Progress, Stack, Text } from '@mantine/core';
import { STAMPS_PER_FREE_CUP } from '@restaurant/shared';
import { IconCup } from '@tabler/icons-react';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { useMyLoyalty } from '../hooks/use-promotions';

export function StampHint() {
  const { data: user } = useCurrentUser();
  const { data: loyalty } = useMyLoyalty(Boolean(user));
  const stamps = loyalty?.stamps ?? 0;
  return (
    <Stack gap={6} p="sm" bg="brand.0" style={{ borderRadius: 14 }}>
      <Group gap={6} wrap="nowrap">
        <IconCup size={18} color="var(--mantine-color-brand-7)" />
        <Text size="xs" fw={600} c="brand.8">
          {user
            ? `Thẻ tích cốc ${stamps}/${STAMPS_PER_FREE_CUP}: còn ${STAMPS_PER_FREE_CUP - stamps} cốc nữa được tặng 1 cốc`
            : `Đăng nhập để tích cốc: mua ${STAMPS_PER_FREE_CUP} cốc tặng 1 cốc`}
        </Text>
      </Group>
      {user && <Progress value={(stamps / STAMPS_PER_FREE_CUP) * 100} size="sm" aria-label="Tiến độ thẻ tích cốc" />}
    </Stack>
  );
}
