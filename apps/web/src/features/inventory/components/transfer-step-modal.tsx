import { SimpleGrid, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type StockTransfer, type TransferLinesInput, formatQuantity, transferLinesSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { QuantityInput } from '@/components/ui/quantity-input';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';

export type TransferStep = 'ship' | 'receive';

const STEPS = {
  ship: {
    title: 'Xuất kho',
    submitLabel: 'Xác nhận đã xuất',
    success: 'Đã xuất hàng, chờ kho nhận xác nhận',
    source: 'Yêu cầu',
    run: stockDocumentApi.shipTransfer,
  },
  receive: {
    title: 'Nhận hàng',
    submitLabel: 'Xác nhận đã nhận',
    success: 'Đã nhập hàng vào kho',
    source: 'Đã xuất',
    run: stockDocumentApi.receiveTransfer,
  },
};

interface TransferStepModalProps {
  transfer: StockTransfer;
  step: TransferStep;
  onDone: () => void;
  onClose: () => void;
}

export function TransferStepModal({ transfer, step, onDone, onClose }: TransferStepModalProps) {
  const { title, submitLabel, success, source, run } = STEPS[step];
  const expected = transfer.items.map(({ requestedQuantity, shippedQuantity }) =>
    step === 'ship' ? requestedQuantity : (shippedQuantity ?? 0),
  );
  const form = useForm({
    initialValues: {
      note: '',
      items: transfer.items.map(({ item }, index) => ({ itemId: item.id, quantity: expected[index] ?? 0 })),
    },
    validate: zod4Resolver(transferLinesSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: TransferLinesInput) => run(transfer.id, values),
    successMessage: success,
    onSuccess: onDone,
  });
  return (
    <FormModal
      title={`${title} ${transfer.code}`}
      submitLabel={submitLabel}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      {transfer.items.map(({ item }, index) => (
        <SimpleGrid key={item.id} cols={2}>
          <div>
            <Text size="sm" fw={500}>
              {item.name}
            </Text>
            <Text size="xs" c="dimmed">
              {source} {formatQuantity(expected[index] ?? 0, item.unit)}
            </Text>
          </div>
          <QuantityInput
            aria-label={`Số lượng ${item.name}`}
            suffix={` ${item.unit}`}
            {...form.getInputProps(`items.${index}.quantity`)}
          />
        </SimpleGrid>
      ))}
      {step === 'receive' && (
        <TextInput label="Ghi chú" description="Bắt buộc khi số nhận khác số đã xuất" {...form.getInputProps('note')} />
      )}
    </FormModal>
  );
}
