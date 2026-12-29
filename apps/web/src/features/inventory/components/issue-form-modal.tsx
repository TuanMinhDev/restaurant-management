import { Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { STOCK_ISSUE_KIND_LABELS, type StockIssueKind, stockIssueSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { SupplierSelect } from '@/features/purchasing/components/supplier-select';
import { labelsToOptions } from '@/lib/to-options';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';
import { type ItemLine, createItemLine } from '../lib/lines';
import { ItemLinesField } from './item-lines-field';

type IssueFormValues = {
  warehouseId: number;
  kind: StockIssueKind;
  supplierId: string | null;
  recipient: string;
  reason: string;
  items: ItemLine[];
};

interface IssueFormModalProps {
  warehouseId: number;
  onClose: () => void;
}

export function IssueFormModal({ warehouseId, onClose }: IssueFormModalProps) {
  const form = useForm<IssueFormValues>({
    initialValues: {
      warehouseId,
      kind: 'DAMAGED',
      supplierId: null,
      recipient: '',
      reason: '',
      items: [createItemLine()],
    },
    validate: zod4Resolver(stockIssueSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: stockDocumentApi.createIssue,
    successMessage: 'Đã lập phiếu xuất, chờ duyệt',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Lập phiếu xuất"
      size="lg"
      submitLabel="Gửi duyệt"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label="Loại xuất"
          allowDeselect={false}
          data={labelsToOptions(STOCK_ISSUE_KIND_LABELS)}
          {...form.getInputProps('kind')}
        />
        {form.values.kind === 'SUPPLIER_RETURN' ? (
          <SupplierSelect label="Trả cho" {...form.getInputProps('supplierId')} />
        ) : (
          <TextInput label="Người nhận" {...form.getInputProps('recipient')} />
        )}
      </SimpleGrid>
      <Textarea label="Lý do" autosize {...form.getInputProps('reason')} />
      <ItemLinesField form={form} />
    </FormModal>
  );
}
