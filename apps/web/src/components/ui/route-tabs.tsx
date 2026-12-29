'use client';

import { ScrollArea, Tabs } from '@mantine/core';
import { useRouter } from 'next/navigation';
import { useCurrentPath, useQueryParams } from '@/hooks/use-route';
import type { ReactNode } from 'react';

export interface RouteTab {
  value: string;
  label: string;
  content: ReactNode;
  isHidden?: boolean;
}

export function RouteTabs({ tabs }: { tabs: RouteTab[] }) {
  const router = useRouter();
  const pathname = useCurrentPath();
  const requested = useQueryParams().get('tab');
  const visible = tabs.filter(({ isHidden }) => !isHidden);
  const active = visible.find(({ value }) => value === requested) ?? visible[0];
  return (
    <Tabs
      value={active?.value ?? null}
      onChange={(value) => router.replace(`${pathname}?tab=${value}`, { scroll: false })}
      keepMounted={false}
    >
      <ScrollArea type="never" mb="lg">
        <Tabs.List style={{ flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
          {visible.map(({ value, label }) => (
            <Tabs.Tab key={value} value={value}>
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </ScrollArea>
      {visible.map(({ value, content }) => (
        <Tabs.Panel key={value} value={value}>
          {content}
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
