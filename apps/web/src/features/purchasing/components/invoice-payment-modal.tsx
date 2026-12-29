import { Divider, Modal, Select, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  type SupplierInvoice,
  type SupplierPaymentInput,
  formatCurrency,
  getStoreDate,
  supplierPaymentSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { type Column, DataRows } from '@/components/ui/data-table';
import { DateInput } from '@/components/ui/date-input';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { SummaryRow } from '@/components/ui/summary-row';
import { TwoLineText } from '@/components/ui/two-line-text';
import { useInventoryFormMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { formatDay } from '@/lib/format-date';
import { labelsToOptions } from '@/lib/to-options';
import { payableApi } from '../api/purchasing.api';

const columns: Column<SupplierInvoice['payments'][number]>[] = [
  {
    header: 'Ngày trả',
    render: ({ paidOn, createdBy }) => <TwoLineText title={formatDay(paidOn)} description={createdBy} />,
  },
  { header: 'Hình thức', render: ({ method }) => PAYMENT_METHOD_LABELS[method] },
  { header: 'Số tiền', align: 'right', render: ({ amount }) => formatCurrency(amount) },
];

function InvoiceSummary({ invoice }: { invoice: SupplierInvoice }) {
  return (
    <Stack gap="xs">
      <SummaryRow label="Phải trả" amount={invoice.amount} />
      <SummaryRow label="Đã trả" amount={invoice.paidAmount} />
      <SummaryRow label="Còn nợ" amount={invoice.amount - invoice.paidAmount} isTotal />
      {invoice.payments.length > 0 && (
        <DataRows
          rows={invoice.payments}
          columns={columns}
          getRowId={({ id }) => id}
          emptyText="Chưa có lần trả nào"
          minWidth={380}
        />
      )}
    </Stack>
  );
}

interface InvoicePaymentModalProps {
  invoice: SupplierInvoice;
  onClose: () => void;
}

export function InvoicePaymentModal({ invoice, onClose }: InvoicePaymentModalProps) {
  const remaining = invoice.amount - invoice.paidAmount;
  const form = useForm<{ amount: number; method: PaymentMethod; paidOn: string; note: string }>({
    initialValues: { amount: remaining, method: 'BANK_TRANSFER', paidOn: getStoreDate(), note: '' },
    validate: zod4Resolver(supplierPaymentSchema),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: SupplierPaymentInput) => payableApi.pay(invoice.id, values),
    successMessage: 'Đã ghi nhận thanh toán',
    onSuccess: onClose,
  });
  const title = `Công nợ ${invoice.supplier.name}`;
  if (remaining === 0) {
    return (
      <Modal opened onClose={onClose} title={title}>
        <InvoiceSummary invoice={invoice} />
      </Modal>
    );
  }
  return (
    <FormModal
      title={title}
      submitLabel="Ghi nhận đã trả"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <InvoiceSummary invoice={invoice} />
      <Divider />
      <Text size="sm" fw={600}>
        Thanh toán mới
      </Text>
      <SimpleGrid cols={2}>
        <MoneyInput label="Số tiền" {...form.getInputProps('amount')} />
        <DateInput label="Ngày trả" {...form.getInputProps('paidOn')} />
        <Select
          label="Hình thức"
          allowDeselect={false}
          data={labelsToOptions(PAYMENT_METHOD_LABELS)}
          {...form.getInputProps('method')}
        />
        <TextInput label="Ghi chú" {...form.getInputProps('note')} />
      </SimpleGrid>
    </FormModal>
  );
}
