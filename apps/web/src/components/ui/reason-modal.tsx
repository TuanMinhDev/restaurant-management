import { Text, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { reasonBodySchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from './form-modal';

interface ReasonModalProps {
  title: string;
  description?: string;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}

export function ReasonModal({ title, description, submitLabel, isSubmitting, onSubmit, onClose }: ReasonModalProps) {
  const form = useForm({ initialValues: { reason: '' }, validate: zod4Resolver(reasonBodySchema) });
  return (
    <FormModal
      title={title}
      submitLabel={submitLabel}
      isSubmitting={isSubmitting}
      onSubmit={form.onSubmit(({ reason }) => onSubmit(reason))}
      onClose={onClose}
    >
      {description && <Text size="sm">{description}</Text>}
      <Textarea label="Lý do" autosize minRows={2} data-autofocus {...form.getInputProps('reason')} />
    </FormModal>
  );
}
