import { Alert, Select, SimpleGrid, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  type InventoryItem,
  type PurchaseRequest,
  type SupplierPrice,
  purchaseOrderSchema,
  roundQuantity,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateInput } from '@/components/ui/date-input';
import { FormModal } from '@/components/ui/form-modal';
import { LineEditor } from '@/components/ui/line-editor';
import { MoneyInput } from '@/components/ui/money-input';
import { QuantityInput } from '@/components/ui/quantity-input';
import { SummaryRow } from '@/components/ui/summary-row';
import { ItemSelect } from '@/features/inventory/components/item-select';
import { useItemOptions } from '@/features/inventory/hooks/use-inventory';
import { useInventoryFormMutation } from '@/features/inventory/hooks/use-inventory-mutation';
import { findItem, getLargestUnit, getUnitFactor, getUnitNames } from '@/features/inventory/lib/items';
import { createUuid } from '@/lib/create-uuid';
import { notifyError } from '@/lib/notify';
import { purchaseApi, supplierApi } from '../api/purchasing.api';
import { useSupplier } from '../hooks/use-purchasing';
import { SupplierSelect } from './supplier-select';

type OrderLine = { key: string; itemId: string | null; unitName: string; quantity: number; unitPrice: number };

type OrderFormValues = {
  supplierId: string | null;
  warehouseId: number;
  requestId: number | null;
  expectedOn: string;
  note: string;
  items: OrderLine[];
};

const EMPTY_LINE = { itemId: null, unitName: '', quantity: 0, unitPrice: 0 };

const applyQuote = (line: OrderLine, quote: SupplierPrice | undefined, items: InventoryItem[]): OrderLine => {
  if (!quote) return line;
  const currentFactor = getUnitFactor(findItem(items, line.itemId), line.unitName);
  return {
    ...line,
    unitName: quote.unitName,
    unitPrice: quote.price,
    quantity: roundQuantity((line.quantity * currentFactor) / quote.factor),
  };
};

interface OrderFormModalProps {
  warehouseId: number;
  request?: PurchaseRequest;
  onClose: () => void;
}

export function OrderFormModal({ warehouseId, request, onClose }: OrderFormModalProps) {
  const { data: items = [] } = useItemOptions();
  const form = useForm<OrderFormValues>({
    initialValues: {
      supplierId: null,
      warehouseId,
      requestId: request?.id ?? null,
      expectedOn: request?.neededOn ?? '',
      note: '',
      items: request?.items.map(({ item, quantity }) => ({
        key: createUuid(),
        itemId: String(item.id),
        unitName: item.unit,
        quantity,
        unitPrice: 0,
      })) ?? [{ ...EMPTY_LINE, key: createUuid() }],
    },
    validate: zod4Resolver(purchaseOrderSchema),
  });
  const { supplierId } = form.values;
  const { data: supplier } = useSupplier(supplierId ? Number(supplierId) : null);
  const save = useInventoryFormMutation(form, {
    mutationFn: purchaseApi.createOrder,
    successMessage: 'Đã tạo đơn đặt hàng',
    onSuccess: onClose,
  });
  const findQuote = (prices: SupplierPrice[], itemId: string | null) =>
    prices.find(({ item }) => String(item.id) === itemId);
  const chooseSupplier = async (value: string | null) => {
    form.setFieldValue('supplierId', value);
    if (!value) return;
    try {
      const { prices } = await supplierApi.get(Number(value));
      form.setFieldValue('items', (lines) =>
        lines.map((line) => applyQuote(line, findQuote(prices, line.itemId), items)),
      );
    } catch (error) {
      notifyError(error as Error);
    }
  };
  const chooseItem = (index: number, itemId: string | null) => {
    const line = { ...form.values.items[index]!, itemId, unitName: getLargestUnit(findItem(items, itemId)) };
    form.setFieldValue(`items.${index}`, applyQuote(line, findQuote(supplier?.prices ?? [], itemId), items));
  };
  const total = form.values.items.reduce(
    (sum, line) => sum + Math.round((line.quantity || 0) * (line.unitPrice || 0)),
    0,
  );
  const unquoted = supplier
    ? form.values.items.filter(({ itemId }) => itemId && !findQuote(supplier.prices, itemId)).length
    : 0;
  return (
    <FormModal
      title={request ? `Đặt hàng theo ${request.code}` : 'Tạo đơn đặt hàng'}
      size="xl"
      submitLabel="Tạo đơn"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <SupplierSelect label="Nhà cung cấp" {...form.getInputProps('supplierId')} onChange={chooseSupplier} />
        <DateInput label="Ngày giao dự kiến" {...form.getInputProps('expectedOn')} />
        <TextInput label="Ghi chú" {...form.getInputProps('note')} />
      </SimpleGrid>
      {unquoted > 0 && (
        <Alert color="turmeric">
          {unquoted} mặt hàng chưa có báo giá của nhà cung cấp này, hãy nhập giá hoặc bỏ dòng.
        </Alert>
      )}
      <LineEditor
        label="Hàng đặt"
        lines={form.values.items}
        addLabel="Thêm mặt hàng"
        error={form.errors.items}
        onAdd={() => form.insertListItem('items', { ...EMPTY_LINE, key: createUuid() })}
        onRemove={(index) => form.removeListItem('items', index)}
      >
        {(line, index) => (
          <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="xs">
            <ItemSelect
              label="Mặt hàng"
              allowedIds={request?.items.map(({ item }) => item.id)}
              {...form.getInputProps(`items.${index}.itemId`)}
              onChange={(itemId) => chooseItem(index, itemId)}
            />
            <Select
              label="Đơn vị"
              allowDeselect={false}
              data={getUnitNames(findItem(items, line.itemId))}
              {...form.getInputProps(`items.${index}.unitName`)}
            />
            <QuantityInput label="Số lượng" {...form.getInputProps(`items.${index}.quantity`)} />
            <MoneyInput label="Đơn giá" {...form.getInputProps(`items.${index}.unitPrice`)} />
          </SimpleGrid>
        )}
      </LineEditor>
      <SummaryRow label="Tổng tiền" amount={total} isTotal />
    </FormModal>
  );
}
