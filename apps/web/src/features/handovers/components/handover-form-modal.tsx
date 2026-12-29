import { Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type HandoverInput, handoverSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useCoworkers } from '@/features/employees/hooks/use-employees';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { toOptions } from '@/lib/to-options';
import { handoverApi } from '../api/handover.api';

type HandoverFormValues = {
  toUserId: string | null;
  shiftName: string;
  openingCash: number;
  closingCash: number;
  inventoryNote: string;
  equipmentNote: string;
  issueNote: string;
};

interface HandoverFormModalProps {
  branchId: number;
  onClose: () => void;
}

export function HandoverFormModal({ branchId, onClose }: HandoverFormModalProps) {
  const { data: coworkers = [] } = useCoworkers(branchId);
  const toInput = ({ toUserId, ...values }: HandoverFormValues): HandoverInput => ({
    ...values,
    branchId,
    toUserId: Number(toUserId),
  });
  const form = useForm<HandoverFormValues>({
    initialValues: {
      toUserId: null,
      shiftName: '',
      openingCash: 0,
      closingCash: 0,
      inventoryNote: '',
      equipmentNote: '',
      issueNote: '',
    },
    validate: (values) => ({
      ...zod4Resolver(handoverSchema)(toInput(values)),
      ...(!values.toUserId && { toUserId: 'Chọn người nhận ca' }),
    }),
  });
  const create = useWorkforceFormMutation(form, {
    mutationFn: (values: HandoverFormValues) => handoverApi.create(toInput(values)),
    successMessage: 'Đã gửi biên bản cho người nhận ca',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Bàn giao ca"
      submitLabel="Gửi bàn giao"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <TextInput label="Ca bàn giao" placeholder="Ca sáng" {...form.getInputProps('shiftName')} />
        <Select label="Người nhận ca" data={toOptions(coworkers)} {...form.getInputProps('toUserId')} />
        <MoneyInput label="Tiền đầu ca" {...form.getInputProps('openingCash')} />
        <MoneyInput label="Tiền cuối ca" {...form.getInputProps('closingCash')} />
      </SimpleGrid>
      <Textarea label="Hàng hóa, nguyên liệu" autosize minRows={2} {...form.getInputProps('inventoryNote')} />
      <Textarea label="Thiết bị" autosize minRows={2} {...form.getInputProps('equipmentNote')} />
      <Textarea label="Sự cố, việc cần làm tiếp" autosize minRows={2} {...form.getInputProps('issueNote')} />
    </FormModal>
  );
}
