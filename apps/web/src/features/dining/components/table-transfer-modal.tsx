import { Select, Text } from '@mantine/core';
import type { TableSession } from '@restaurant/shared';
import { type FormEvent, useState } from 'react';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { diningApi } from '../api/dining.api';
import { useFloor } from '../hooks/use-dining';
import { listTables, toTableOptions } from '../lib';

interface TableTransferModalProps {
  session: TableSession;
  mode: 'move' | 'merge';
  onClose: () => void;
}

const TEXTS = {
  move: {
    title: 'Chuyển sang bàn khác',
    description: 'Các lượt gọi giữ nguyên, chỉ đổi bàn.',
    submit: 'Chuyển bàn',
    success: 'Đã chuyển bàn',
  },
  merge: {
    title: 'Gộp vào bàn khác',
    description: 'Mọi lượt gọi và số khách chuyển sang bàn được chọn, bàn này trống lại.',
    submit: 'Gộp bàn',
    success: 'Đã gộp bàn',
  },
};

export function TableTransferModal({ session, mode, onClose }: TableTransferModalProps) {
  const { data: areas = [] } = useFloor(session.branchId);
  const [tableId, setTableId] = useState<string | null>(null);
  const texts = TEXTS[mode];
  const transfer = useServiceMutation({
    mutationFn: (id: number) => {
      if (mode === 'move') return diningApi.moveTable(session.id, id);
      const target = listTables(areas).find((table) => table.id === id)?.visit;
      return target
        ? diningApi.mergeTable(session.id, target.id)
        : Promise.reject(new Error('Bàn vừa trống, hãy chọn lại'));
    },
    successMessage: texts.success,
    onSuccess: onClose,
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    transfer.mutate(Number(tableId));
  };
  return (
    <FormModal
      title={texts.title}
      submitLabel={texts.submit}
      canSubmit={tableId !== null}
      isSubmitting={transfer.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <Text size="sm">{texts.description}</Text>
      <Select
        label={mode === 'move' ? 'Bàn trống' : 'Bàn đang có khách'}
        placeholder="Chọn bàn"
        nothingFoundMessage="Không có bàn phù hợp"
        data={toTableOptions(
          areas,
          ({ id, visit }) => id !== session.table.id && Boolean(visit) === (mode === 'merge'),
        )}
        value={tableId}
        onChange={setTableId}
      />
    </FormModal>
  );
}
