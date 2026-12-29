import { Group, Modal, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { type Column, DataRows } from './data-table';
import { DetailField } from './detail-field';

interface DocumentModalProps<Line> {
  title: string;
  subtitle: string;
  status: ReactNode;
  fields: { label: string; value: ReactNode }[];
  lines: Line[];
  columns: Column<Line>[];
  getLineId: (line: Line) => number;
  minWidth?: number;
  actions?: ReactNode;
  onClose: () => void;
}

export function DocumentModal<Line>({
  title,
  subtitle,
  status,
  fields,
  lines,
  columns,
  getLineId,
  minWidth = 520,
  actions,
  onClose,
}: DocumentModalProps<Line>) {
  return (
    <Modal opened onClose={onClose} title={title} size="xl">
      <Stack>
        <Group justify="space-between">
          <Text size="sm" c="dimmed">
            {subtitle}
          </Text>
          {status}
        </Group>
        <SimpleGrid cols={{ base: 2, sm: 3 }}>
          {fields.map(({ label, value }) => (
            <DetailField key={label} label={label} value={value} />
          ))}
        </SimpleGrid>
        <Paper>
          <DataRows
            rows={lines}
            columns={columns}
            getRowId={getLineId}
            emptyText="Phiếu chưa có mặt hàng"
            minWidth={minWidth}
          />
        </Paper>
        {actions && (
          <Group justify="flex-end" gap="xs">
            {actions}
          </Group>
        )}
      </Stack>
    </Modal>
  );
}
