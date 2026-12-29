import { Code, Modal, SimpleGrid, Stack, Text } from '@mantine/core';
import type { AuditEntry } from '@restaurant/shared';
import { getActionLabel } from '../lib';

function Snapshot({ label, value }: { label: string; value: unknown }) {
  return (
    <Stack gap="xs">
      <Text size="sm" fw={600}>
        {label}
      </Text>
      <Code block>{value ? JSON.stringify(value, null, 2) : 'Không có'}</Code>
    </Stack>
  );
}

export function AuditDetailModal({ entry, onClose }: { entry: AuditEntry; onClose: () => void }) {
  return (
    <Modal opened onClose={onClose} title={getActionLabel(entry.action)} size="xl">
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <Snapshot label="Trước" value={entry.before} />
        <Snapshot label="Sau" value={entry.after} />
      </SimpleGrid>
    </Modal>
  );
}
