import { Button, Stack, Text, Textarea } from '@mantine/core';
import { useState } from 'react';
import { useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { customerApi } from '../api/customer.api';

interface CustomerNoteProps {
  customerId: number;
  note: string | null;
  canEdit: boolean;
}

export function CustomerNote({ customerId, note, canEdit }: CustomerNoteProps) {
  const [value, setValue] = useState(note ?? '');
  const save = useServiceMutation({
    mutationFn: () => customerApi.saveNote(customerId, value),
    successMessage: 'Đã lưu ghi chú',
  });
  if (!canEdit) return note && <Text size="sm">Ghi chú: {note}</Text>;
  return (
    <Stack gap="xs">
      <Textarea
        label="Ghi chú chăm sóc"
        placeholder="Dị ứng, sở thích, chỗ ngồi quen..."
        autosize
        minRows={2}
        maxLength={500}
        value={value}
        onChange={(event) => setValue(event.currentTarget.value)}
      />
      {value !== (note ?? '') && (
        <Button size="xs" w="fit-content" loading={save.isPending} onClick={() => save.mutate()}>
          Lưu ghi chú
        </Button>
      )}
    </Stack>
  );
}
