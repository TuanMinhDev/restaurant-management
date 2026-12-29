'use client';

import { MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { type ReactNode, useState } from 'react';
import { theme } from '@/config/theme';
import { createQueryClient } from '@/lib/query-client';
import { RealtimeProvider } from './realtime-provider';
import { StoreHydrator } from './store-hydrator';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider theme={theme} forceColorScheme="light">
        <ModalsProvider>
          <Notifications position="top-right" />
          <StoreHydrator />
          <RealtimeProvider>{children}</RealtimeProvider>
        </ModalsProvider>
      </MantineProvider>
      <ReactQueryDevtools buttonPosition="bottom-left" />
    </QueryClientProvider>
  );
}
