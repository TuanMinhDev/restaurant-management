import { Button, Group, Modal, SimpleGrid, Stack, Text } from '@mantine/core';
import { type AssetDetail, MAINTENANCE_KIND_LABELS, type MaintenanceLog, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { DetailField } from '@/components/ui/detail-field';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { TwoLineText } from '@/components/ui/two-line-text';
import { IncidentStatusBadge } from '@/features/incidents/components/incident-badges';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { useAsset } from '../hooks/use-assets';
import { AssetFormModal } from './asset-form-modal';
import { AssetStatusBadge } from './asset-status-badge';
import { MaintenanceFormModal } from './maintenance-form-modal';

const maintenanceColumns: Column<MaintenanceLog>[] = [
  {
    header: 'Lần làm',
    render: ({ kind, performedOn }) => (
      <TwoLineText title={formatDay(performedOn)} description={MAINTENANCE_KIND_LABELS[kind]} />
    ),
  },
  { header: 'Nội dung', render: ({ note, vendor }) => <TwoLineText title={note} description={vendor} /> },
  { header: 'Chi phí', align: 'right', render: ({ cost }) => formatCurrency(cost) },
];

function AssetContent({ asset }: { asset: AssetDetail }) {
  const [modal, setModal] = useState<'edit' | 'maintain' | null>(null);
  const closeModal = () => setModal(null);
  return (
    <Stack>
      <Group justify="space-between">
        <AssetStatusBadge status={asset.status} />
        <Group gap="xs">
          <Button size="xs" variant="default" onClick={() => setModal('edit')}>
            Sửa
          </Button>
          {asset.status !== 'RETIRED' && (
            <Button size="xs" onClick={() => setModal('maintain')}>
              Ghi bảo trì, sửa chữa
            </Button>
          )}
        </Group>
      </Group>
      <SimpleGrid cols={{ base: 2, xs: 3 }}>
        <DetailField label="Mã" value={asset.code} />
        <DetailField label="Nhóm" value={asset.groupName} />
        <DetailField label="Chi nhánh" value={asset.branch.name} />
        <DetailField label="Số máy" value={asset.serialNumber} />
        <DetailField label="Ngày mua" value={asset.purchasedOn && formatDay(asset.purchasedOn)} />
        <DetailField label="Giá mua" value={formatCurrency(asset.purchasePrice)} />
        <DetailField label="Bảo hành đến" value={asset.warrantyUntil && formatDay(asset.warrantyUntil)} />
        <DetailField label="Lần bảo trì tới" value={asset.nextMaintenanceOn && formatDay(asset.nextMaintenanceOn)} />
        <DetailField label="Đã chi bảo trì, sửa" value={formatCurrency(asset.maintenanceCost)} />
      </SimpleGrid>
      {asset.note && <Text size="sm">Ghi chú: {asset.note}</Text>}
      <Section title="Lịch sử bảo trì">
        <DataRows
          rows={asset.maintenances}
          columns={maintenanceColumns}
          getRowId={({ id }) => id}
          emptyText="Chưa bảo trì lần nào"
          minWidth={420}
        />
      </Section>
      {asset.incidents.length > 0 && (
        <Section title="Sự cố">
          <Stack gap="sm">
            {asset.incidents.map(({ id, title, occurredAt, status }) => (
              <Group key={id} justify="space-between" wrap="nowrap">
                <TwoLineText title={title} description={formatDateTime(occurredAt)} />
                <IncidentStatusBadge status={status} />
              </Group>
            ))}
          </Stack>
        </Section>
      )}
      {modal === 'edit' && <AssetFormModal branchId={asset.branch.id} asset={asset} onClose={closeModal} />}
      {modal === 'maintain' && <MaintenanceFormModal asset={asset} onClose={closeModal} />}
    </Stack>
  );
}

export function AssetDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const query = useAsset(id);
  return (
    <Modal opened onClose={onClose} title={query.data?.name ?? 'Thiết bị'} size="lg">
      <QueryState query={query}>{(asset) => <AssetContent asset={asset} />}</QueryState>
    </Modal>
  );
}
