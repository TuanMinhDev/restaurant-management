import { Paper } from '@mantine/core';
import type { KpiReviewItem } from '@restaurant/shared';
import { type Column, DataRows } from '@/components/ui/data-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { describeTarget, formatMetric } from '../lib';

const columns: Column<KpiReviewItem>[] = [
  { header: 'Tiêu chí', render: ({ label, note }) => <TwoLineText title={label} description={note} /> },
  { header: 'Trọng số', align: 'right', render: ({ weight }) => `${weight}%` },
  { header: 'Yêu cầu', render: describeTarget },
  { header: 'Thực tế', render: ({ metric, actual }) => formatMetric(metric, actual) },
  { header: 'Điểm', align: 'right', render: ({ score }) => score ?? '-' },
];

export function KpiItemTable({ items }: { items: KpiReviewItem[] }) {
  return (
    <Paper>
      <DataRows
        rows={items}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Phiếu chưa có tiêu chí"
        minWidth={600}
      />
    </Paper>
  );
}
