'use client';

import { Box, Text, Title } from '@mantine/core';
import type { QueueEntry } from '@restaurant/shared';
import { QueryState } from '@/components/ui/query-state';
import { BRAND } from '@/config/brand';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useOrderQueue } from '../hooks/use-orders';
import classes from './queue-display-view.module.css';

interface QueueColumnProps {
  title: string;
  entries: QueueEntry[];
  isReady?: boolean;
}

function QueueColumn({ title, entries, isReady }: QueueColumnProps) {
  return (
    <section className={classes.column} data-ready={isReady || undefined}>
      <Title order={2} className={classes.heading}>
        {title}
      </Title>
      <div className={classes.numbers} aria-live={isReady ? 'polite' : undefined}>
        {entries.map(({ orderId, queueNumber }) => (
          <span key={orderId} className={classes.number}>
            {queueNumber}
          </span>
        ))}
      </div>
    </section>
  );
}

export function QueueDisplayView() {
  const { requiredBranch } = useWorkBranch();
  const query = useOrderQueue(requiredBranch?.id ?? null);
  return (
    <Box className={classes.screen}>
      <header className={classes.header}>
        <Text fw={800} fz={28}>
          {BRAND.name}
        </Text>
        <Text>{requiredBranch?.name}</Text>
      </header>
      <QueryState query={query}>
        {({ preparing, ready }) => (
          <div className={classes.board}>
            <QueueColumn title="Đang pha" entries={preparing} />
            <QueueColumn title="Mời nhận nước" entries={ready} isReady />
          </div>
        )}
      </QueryState>
    </Box>
  );
}
