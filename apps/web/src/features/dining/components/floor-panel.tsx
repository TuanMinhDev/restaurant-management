import { SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { FloorTable } from '@restaurant/shared';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { useNow } from '@/hooks/use-now';
import { useFloor } from '../hooks/use-dining';
import { listTables } from '../lib';
import { OpenTableModal } from './open-table-modal';
import { TableCard } from './table-card';
import { TableSessionDrawer } from './table-session-drawer';

export function FloorPanel({ branchId }: { branchId: number }) {
  const query = useFloor(branchId);
  const now = useNow();
  const [opening, setOpening] = useState<FloorTable | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const select = (table: FloorTable) => (table.visit ? setSessionId(table.visit.id) : setOpening(table));
  return (
    <>
      <QueryState query={query}>
        {(areas) => {
          const tables = listTables(areas);
          const guests = tables.reduce((sum, { visit }) => sum + (visit?.guests ?? 0), 0);
          if (tables.length === 0) {
            return <EmptyState title="Chưa có bàn nào" description="Quản lý thêm khu vực và bàn ở tab Sơ đồ bàn." />;
          }
          return (
            <Stack gap="lg">
              <Text size="sm" c="dimmed">
                {tables.filter(({ visit }) => visit).length}/{tables.length} bàn đang có khách, tổng {guests} khách
              </Text>
              {areas.map((area) => (
                <Stack key={area.id} gap="sm">
                  <Title order={2} fz={17}>
                    {area.name}
                  </Title>
                  <SimpleGrid cols={{ base: 2, sm: 3, md: 4, xl: 6 }} spacing="sm">
                    {listTables([area]).map((table) => (
                      <TableCard key={table.id} table={table} now={now} onSelect={select} />
                    ))}
                  </SimpleGrid>
                </Stack>
              ))}
            </Stack>
          );
        }}
      </QueryState>
      {opening && (
        <OpenTableModal
          table={opening}
          onOpened={(id) => {
            setOpening(null);
            setSessionId(id);
          }}
          onClose={() => setOpening(null)}
        />
      )}
      {sessionId && <TableSessionDrawer key={sessionId} sessionId={sessionId} onClose={() => setSessionId(null)} />}
    </>
  );
}
