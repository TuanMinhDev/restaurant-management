import { Button, Grid, Group, SimpleGrid } from '@mantine/core';
import { type CashSessionDetail, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { StatCard } from '@/components/ui/stat-card';
import { formatDateTime } from '@/lib/format-date';
import { useCurrentCashSession } from '../hooks/use-cashier';
import { CashMovementList } from './cash-movement-list';
import { CashMovementModal } from './cash-movement-modal';
import { CashTotals } from './cash-totals';
import { CloseSessionModal } from './close-session-modal';
import { OpenSessionPanel } from './open-session-panel';

function OpenSession({ session }: { session: CashSessionDetail }) {
  const [modal, setModal] = useState<'movement' | 'close' | null>(null);
  const closeModal = () => setModal(null);
  const { totals } = session;
  return (
    <>
      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} mb="lg">
        <StatCard label="Tiền trong két" value={formatCurrency(totals.expectedCash)} />
        <StatCard label="Bán hàng tiền mặt" value={formatCurrency(totals.cashSales)} />
        <StatCard label="Chuyển khoản" value={formatCurrency(totals.transferSales)} />
        <StatCard label="Lượt thu" value={String(totals.paymentCount)} />
      </SimpleGrid>
      <Grid gap="md">
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Section title={`Ca mở lúc ${formatDateTime(session.openedAt)}`}>
            <CashTotals session={session} />
            <Button fullWidth mt="lg" onClick={() => setModal('close')}>
              Chốt ca tiền
            </Button>
          </Section>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 7 }}>
          <Section
            title="Thu, chi trong ca"
            actions={
              <Group>
                <AddButton size="xs" variant="light" onClick={() => setModal('movement')}>
                  Thu, chi tiền mặt
                </AddButton>
              </Group>
            }
          >
            <CashMovementList movements={session.movements} />
          </Section>
        </Grid.Col>
      </Grid>
      {modal === 'movement' && <CashMovementModal branchId={session.branch.id} onClose={closeModal} />}
      {modal === 'close' && <CloseSessionModal session={session} onClose={closeModal} />}
    </>
  );
}

export function CurrentSessionPanel({ branchId }: { branchId: number }) {
  const query = useCurrentCashSession(branchId);
  return (
    <QueryState query={query}>
      {(session) => (session ? <OpenSession session={session} /> : <OpenSessionPanel branchId={branchId} />)}
    </QueryState>
  );
}
