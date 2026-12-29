import { SimpleGrid, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type PurchaseOrder, stockReceiptSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { LineEditor } from '@/components/ui/line-editor';
import { MoneyInput } from '@/components/ui/money-input';
import { SummaryRow } from '@/components/ui/summary-row';
import { SupplierSelect } from '@/features/purchasing/components/supplier-select';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';
import {
  type ReceiptFormValues,
  type ReceiptLineValues,
  createReceiptLine,
  getReceiptTotal,
  getReceiptValues,
} from '../lib/receipt-form';
import { ReceiptLineFields } from './receipt-line-fields';

interface ReceiptFormModalProps {
  warehouseId: number;
  order?: PurchaseOrder;
  onClose: () => void;
}

export function ReceiptFormModal({ warehouseId, order, onClose }: ReceiptFormModalProps) {
  const form = useForm<ReceiptFormValues>({
    initialValues: getReceiptValues(warehouseId, order),
    validate: zod4Resolver(stockReceiptSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: stockDocumentApi.createReceipt,
    successMessage: 'Đã lập phiếu nhập, chờ duyệt',
    onSuccess: onClose,
  });
  const updateLine = (index: number, changes: Partial<ReceiptLineValues>) =>
    form.setFieldValue(`items.${index}`, (line: ReceiptLineValues) => ({ ...line, ...changes }));
  return (
    <FormModal
      title={order ? `Nhận hàng đơn ${order.code}` : 'Lập phiếu nhập'}
      size="xl"
      submitLabel="Gửi duyệt"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <SupplierSelect
          label="Nhà cung cấp"
          description="Để trống nếu là tồn đầu hoặc hàng tặng"
          clearable
          disabled={Boolean(order)}
          {...form.getInputProps('supplierId')}
        />
        <TextInput
          label="Số hóa đơn, phiếu giao"
          description="Ghi theo chứng từ của bên giao"
          {...form.getInputProps('documentNo')}
        />
        <MoneyInput
          label="Chi phí kèm theo"
          description="Vận chuyển, bốc xếp, chia vào giá vốn"
          {...form.getInputProps('extraCost')}
        />
        <TextInput label="Ghi chú" description="Thông tin thêm cho người duyệt" {...form.getInputProps('note')} />
      </SimpleGrid>
      <LineEditor
        label="Hàng nhận"
        lines={form.values.items}
        addLabel="Thêm mặt hàng"
        error={form.errors.items}
        onAdd={() => form.insertListItem('items', createReceiptLine())}
        onRemove={(index) => form.removeListItem('items', index)}
      >
        {(line, index) => (
          <ReceiptLineFields
            line={line}
            allowedIds={order?.items.map(({ item }) => item.id)}
            getInputProps={(field) => form.getInputProps(`items.${index}.${field}`)}
            onChange={(changes) => updateLine(index, changes)}
          />
        )}
      </LineEditor>
      <SummaryRow label="Tổng tiền hàng đạt" amount={getReceiptTotal(form.values)} isTotal />
    </FormModal>
  );
}
