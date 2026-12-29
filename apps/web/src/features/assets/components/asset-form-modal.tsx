import { NumberInput, Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { ASSET_STATUS_LABELS, type Asset, type AssetStatus, assetSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateInput } from '@/components/ui/date-input';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions } from '@/lib/to-options';
import { assetApi } from '../api/asset.api';

type AssetFormValues = {
  branchId: number;
  code: string;
  name: string;
  groupName: string;
  serialNumber: string;
  purchasedOn: string;
  purchasePrice: number;
  warrantyUntil: string;
  status: AssetStatus;
  maintenanceDays: number | null;
  nextMaintenanceOn: string;
  note: string;
};

interface AssetFormModalProps {
  branchId: number;
  asset: Asset | null;
  onClose: () => void;
}

export function AssetFormModal({ branchId, asset, onClose }: AssetFormModalProps) {
  const form = useForm<AssetFormValues>({
    initialValues: {
      branchId,
      code: asset?.code ?? '',
      name: asset?.name ?? '',
      groupName: asset?.groupName ?? '',
      serialNumber: asset?.serialNumber ?? '',
      purchasedOn: asset?.purchasedOn ?? '',
      purchasePrice: asset?.purchasePrice ?? 0,
      warrantyUntil: asset?.warrantyUntil ?? '',
      status: asset?.status ?? 'ACTIVE',
      maintenanceDays: asset?.maintenanceDays ?? null,
      nextMaintenanceOn: asset?.nextMaintenanceOn ?? '',
      note: asset?.note ?? '',
    },
    validate: zod4Resolver(assetSchema),
  });
  const save = useServiceFormMutation(form, {
    mutationFn: async (values: AssetFormValues) => {
      await assetApi.save(values, asset?.id);
    },
    successMessage: 'Đã lưu thiết bị',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={asset ? `Sửa ${asset.name}` : 'Thêm thiết bị'}
      size="lg"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <TextInput label="Tên thiết bị" data-autofocus {...form.getInputProps('name')} />
        <TextInput label="Mã" placeholder="BEP-01" {...form.getInputProps('code')} />
        <TextInput label="Nhóm" placeholder="Quầy pha chế, điện lạnh..." {...form.getInputProps('groupName')} />
        <TextInput label="Số máy" {...form.getInputProps('serialNumber')} />
        <DateInput label="Ngày mua" {...form.getInputProps('purchasedOn')} />
        <MoneyInput label="Giá mua" {...form.getInputProps('purchasePrice')} />
        <DateInput label="Bảo hành đến" {...form.getInputProps('warrantyUntil')} />
        <Select
          label="Tình trạng"
          allowDeselect={false}
          data={labelsToOptions(ASSET_STATUS_LABELS)}
          {...form.getInputProps('status')}
        />
        <NumberInput
          label="Bảo trì mỗi"
          placeholder="Không bảo trì định kỳ"
          suffix=" ngày"
          min={1}
          value={form.values.maintenanceDays ?? ''}
          error={form.errors.maintenanceDays}
          onChange={(value) => form.setFieldValue('maintenanceDays', Number(value) || null)}
        />
        <DateInput label="Lần bảo trì tới" {...form.getInputProps('nextMaintenanceOn')} />
      </SimpleGrid>
      <Textarea label="Ghi chú" autosize minRows={2} {...form.getInputProps('note')} />
    </FormModal>
  );
}
