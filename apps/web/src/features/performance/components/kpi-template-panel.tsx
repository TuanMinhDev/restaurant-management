import { Paper } from '@mantine/core';
import { type KpiTemplate, PERMISSIONS, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { formatDateTime } from '@/lib/format-date';
import { useKpiTemplates } from '../hooks/use-kpi';
import { KpiTemplateModal } from './kpi-template-modal';

const columns: Column<KpiTemplate>[] = [
  {
    header: 'Vị trí',
    render: ({ position, version }) => (
      <TwoLineText title={position.name} description={version ? `Phiên bản ${version}` : 'Chưa có mẫu'} />
    ),
  },
  {
    header: 'Tiêu chí',
    render: ({ criteria }) => criteria.map(({ label, weight }) => `${label} ${weight}%`).join(', ') || '-',
  },
  { header: 'Thưởng tối đa', align: 'right', render: ({ bonusAmount }) => formatCurrency(bonusAmount) },
  {
    header: 'Sửa lần cuối',
    render: ({ updatedAt, updatedBy }) =>
      updatedAt ? <TwoLineText title={formatDateTime(updatedAt)} description={updatedBy} /> : '-',
  },
];

export function KpiTemplatePanel() {
  const query = useKpiTemplates();
  const canEdit = usePermissions().can(PERMISSIONS.KPI_TEMPLATE);
  const [selected, setSelected] = useState<KpiTemplate | null>(null);
  return (
    <>
      <Paper>
        <QueryState query={query}>
          {(templates) => (
            <DataRows
              rows={templates}
              columns={columns}
              getRowId={({ position }) => position.id}
              emptyText="Chưa có vị trí nào"
              minWidth={820}
              onRowClick={canEdit ? setSelected : undefined}
            />
          )}
        </QueryState>
      </Paper>
      {selected && <KpiTemplateModal template={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
