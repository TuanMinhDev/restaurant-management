'use client';

import { Button, Modal, SegmentedControl, SimpleGrid } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { KitchenTicket } from '@restaurant/shared';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { BranchScope } from '@/features/branches/components/branch-scope';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { BranchOptionList } from '@/features/menu/components/branch-option-list';
import { useNow } from '@/hooks/use-now';
import { useKitchenTickets } from '../hooks/use-kitchen';
import { KitchenTicketCard } from './kitchen-ticket-card';

const CLOCK_INTERVAL_MS = 15_000;

type TicketFilter = 'active' | 'done';

const isTicketDone = ({ items }: KitchenTicket) => items.every(({ status }) => status === 'DONE');

function KitchenBoard({ branchId }: { branchId: number }) {
  const query = useKitchenTickets(branchId);
  const now = useNow(CLOCK_INTERVAL_MS);
  const [filter, setFilter] = useState<TicketFilter>('active');
  return (
    <QueryState query={query}>
      {(tickets) => {
        const done = tickets.filter(isTicketDone);
        const active = tickets.filter((ticket) => !isTicketDone(ticket));
        const visible = filter === 'done' ? done : active;
        return (
          <>
            <SegmentedControl
              mb="md"
              aria-label="Lọc đơn"
              value={filter}
              onChange={(value) => setFilter(value as TicketFilter)}
              data={[
                { value: 'active', label: `Cần làm (${active.length})` },
                { value: 'done', label: `Chờ lấy đi (${done.length})` },
              ]}
            />
            {visible.length === 0 ? (
              <EmptyState
                title={filter === 'done' ? 'Không có đơn chờ lấy' : 'Không có món cần làm'}
                description={filter === 'done' ? undefined : 'Đơn mới sẽ tự hiện ở đây khi nhân viên xác nhận.'}
              />
            ) : (
              <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }} style={{ alignItems: 'start' }}>
                {visible.map((ticket) => (
                  <KitchenTicketCard key={ticket.orderId} ticket={ticket} branchId={branchId} now={now} />
                ))}
              </SimpleGrid>
            )}
          </>
        );
      }}
    </QueryState>
  );
}

function SoldOutOptions() {
  const [isOpen, { open, close }] = useDisclosure();
  return (
    <>
      <Button variant="default" onClick={open}>
        Báo hết topping
      </Button>
      <Modal opened={isOpen} onClose={close} title="Size và topping còn bán">
        <BranchScope>{(branchId) => <BranchOptionList branchId={branchId} />}</BranchScope>
      </Modal>
    </>
  );
}

export function KitchenView() {
  return (
    <>
      <PageHeader
        title="Pha chế"
        actions={
          <>
            <WorkBranchSelect />
            <SoldOutOptions />
          </>
        }
      />
      <BranchScope>{(branchId) => <KitchenBoard branchId={branchId} />}</BranchScope>
    </>
  );
}
