import { Input, Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  type Asset,
  MAINTENANCE_KIND_LABELS,
  type MaintenanceKind,
  type PaymentMethod,
  getStoreDate,
  maintenanceSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateInput } from '@/components/ui/date-input';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { PaymentMethodControl } from '@/components/ui/payment-method-control';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions } from '@/lib/to-options';
import { assetApi } from '../api/asset.api';

type MaintenanceFormValues = {
  kind: MaintenanceKind;
  performedOn: string;
  vendor: string;
  cost: number;
  method: PaymentMethod;
  note: string;
};

export function MaintenanceFormModal({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const form = useForm<MaintenanceFormValues>({
    initialValues: {
      kind: asset.status === 'ACTIVE' ? 'PERIODIC' : 'REPAIR',
      performedOn: getStoreDate(),
      vendor: '',
      cost: 0,
      method: 'CASH',
      note: '',
    },
    validate: zod4Resolver(maintenanceSchema),
  });
  const record = useServiceFormMutation(form, {
    mutationFn: async (values: MaintenanceFormValues) => {
      await assetApi.recordMaintenance(asset.id, values);
    },
    successMessage: 'Đã ghi bảo trì',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={`Bảo trì, sửa ${asset.name}`}
      isSubmitting={record.isPending}
      onSubmit={form.onSubmit((values) => record.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label="Loại"
          allowDeselect={false}
          data={labelsToOptions(MAINTENANCE_KIND_LABELS)}
          {...form.getInputProps('kind')}
        />
        <DateInput label="Ngày làm" {...form.getInputProps('performedOn')} />
        <TextInput label="Đơn vị làm" {...form.getInputProps('vendor')} />
        <MoneyInput
          label="Chi phí"
          description="Tự chuyển sang mục Chi phí để duyệt"
          inputWrapperOrder={['label', 'input', 'description', 'error']}
          {...form.getInputProps('cost')}
        />
      </SimpleGrid>
      {form.values.cost > 0 && (
        <Input.Wrapper label="Trả bằng">
          <PaymentMethodControl {...form.getInputProps('method')} />
        </Input.Wrapper>
      )}
      <Textarea label="Đã làm gì" autosize minRows={2} {...form.getInputProps('note')} />
    </FormModal>
  );
}
