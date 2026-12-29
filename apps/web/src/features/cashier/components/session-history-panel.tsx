import { type CashSession, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataTable } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useListParams } from '@/hooks/use-list-params';
import { formatDateTime, formatTime } from '@/lib/format-date';
import { useCashSessions } from '../hooks/use-cashier';
import { CashDifference, CashSessionStatusBadge } from './cash-badges';
import { SessionDetailModal } from './session-detail-modal';

const columns: Column<CashSession>[] = [
  { header: 'Người thu', render: ({ cashier }) => cashier.name },
  {
    header: 'Thời gian',
    render: ({ openedAt, closedAt }) => (
      <TwoLineText title={formatDateTime(openedAt)} description={closedAt && `Chốt lúc ${formatTime(closedAt)}`} />
    ),
  },
  { header: 'Đầu ca', align: 'right', render: ({ openingFloat }) => formatCurrency(openingFloat) },
  {
    header: 'Phải có',
    align: 'right',
    render: ({ expectedCash }) => expectedCash !== null && formatCurrency(expectedCash),
  },
  { header: 'Chênh lệch', align: 'right', render: ({ difference }) => <CashDifference amount={difference} /> },
  { header: 'Trạng thái', render: ({ status }) => <CashSessionStatusBadge status={status} /> },
];

export function SessionHistoryPanel({ branchId }: { branchId: number }) {
  const { params, setPage } = useListParams({ branchId });
  const query = useCashSessions(params);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  return (
    <>
      <DataTable
        query={query}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có ca tiền"
        onRowClick={({ id }) => setSelectedId(id)}
        onPageChange={setPage}
      />
      {selectedId && <SessionDetailModal id={selectedId} onClose={() => setSelectedId(null)} />}
    </>
  );
}
