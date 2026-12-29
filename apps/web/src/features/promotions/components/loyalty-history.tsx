import { type LoyaltyEntry, LOYALTY_KIND_LABELS } from '@restaurant/shared';
import { type Column, DataRows } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { formatDateTime } from '@/lib/format-date';

const columns: Column<LoyaltyEntry>[] = [
  {
    header: 'Nội dung',
    render: ({ kind, note }) => <TwoLineText title={LOYALTY_KIND_LABELS[kind]} description={note} />,
  },
  { header: 'Lúc', render: ({ createdAt }) => formatDateTime(createdAt) },
  { header: 'Điểm', align: 'right', render: ({ points }) => (points > 0 ? `+${points}` : points) },
  { header: 'Còn lại', align: 'right', render: ({ balance }) => balance },
];

export const LoyaltyHistory = ({ entries }: { entries: LoyaltyEntry[] }) => (
  <DataRows
    rows={entries}
    columns={columns}
    getRowId={({ id }) => id}
    emptyText="Chưa có lần tích điểm nào"
    minWidth={440}
  />
);
