'use client';

import { Button, Center, CopyButton, Paper, Stack, Text, Title } from '@mantine/core';
import { IconCheck, IconCopy, IconWifi } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { BrandLink } from '@/components/layout/brand-link';
import { QueryState } from '@/components/ui/query-state';
import { ROUTES } from '@/config/routes';
import { http } from '@/lib/http-client';

const getAddress = () => http.get<{ address: string | null }>('/sync/ip');

export function NetworkAddressView() {
  const query = useQuery({ queryKey: ['network-address'], queryFn: getAddress, staleTime: 0, gcTime: 0 });
  return (
    <Center mih="100dvh" p="md">
      <Stack align="center" gap="lg" maw={460} w="100%">
        <BrandLink href={ROUTES.home} />
        <Paper p="xl" w="100%">
          <QueryState query={query}>
            {({ address }) => (
              <Stack align="center" gap="sm" ta="center">
                <IconWifi size={36} color="var(--mantine-color-brand-6)" />
                <Text size="sm" c="dimmed">
                  Địa chỉ IP của mạng bạn đang dùng
                </Text>
                <Title order={1} fz={{ base: 26, sm: 34 }} style={{ wordBreak: 'break-all' }}>
                  {address ?? 'Không xác định được'}
                </Title>
                {address && (
                  <CopyButton value={address}>
                    {({ copied, copy }) => (
                      <Button
                        size="md"
                        leftSection={copied ? <IconCheck size={18} /> : <IconCopy size={18} />}
                        onClick={copy}
                      >
                        {copied ? 'Đã chép' : 'Chép địa chỉ IP'}
                      </Button>
                    )}
                  </CopyButton>
                )}
                <Text size="sm" c="dimmed">
                  Hãy mở trang này bằng wifi của quán rồi gửi dãy số trên cho quản lý. Quản lý điền vào Chấm công, mục
                  Mạng của cửa hàng, để nhân viên bấm vào ca được ghi nhận ngay.
                </Text>
              </Stack>
            )}
          </QueryState>
        </Paper>
      </Stack>
    </Center>
  );
}
