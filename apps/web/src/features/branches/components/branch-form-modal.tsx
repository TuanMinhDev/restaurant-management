import { Autocomplete, Grid, Select, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { BANKS, type Branch, type BranchInput, branchSchema, findBank } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { TimeInput } from '@/components/ui/time-input';
import { branchApi } from '../api/branch.api';
import { branchKeys } from '../api/branch.keys';

const BANK_NAMES = BANKS.map(({ name }) => name);

const EMPTY_BRANCH: BranchInput = {
  code: '',
  name: '',
  address: '',
  phone: '',
  openTime: '08:00',
  closeTime: '22:00',
  deliveryFee: 0,
  deliveryArea: '',
  minDeliverySubtotal: 0,
  freeDeliverySubtotal: null,
  bankName: '',
  bankAccountNumber: '',
  bankAccountName: '',
  status: 'ACTIVE',
};

const toFormValues = (branch: Branch): BranchInput => ({
  code: branch.code,
  name: branch.name,
  address: branch.address,
  phone: branch.phone,
  openTime: branch.openTime,
  closeTime: branch.closeTime,
  deliveryFee: branch.deliveryFee,
  deliveryArea: branch.deliveryArea ?? '',
  minDeliverySubtotal: branch.minDeliverySubtotal,
  freeDeliverySubtotal: branch.freeDeliverySubtotal,
  bankName: branch.bankName ?? '',
  bankAccountNumber: branch.bankAccountNumber ?? '',
  bankAccountName: branch.bankAccountName ?? '',
  status: branch.status,
});

const HALF = { base: 12, xs: 6 };

interface BranchFormModalProps {
  branch: Branch | null;
  onClose: () => void;
}

export function BranchFormModal({ branch, onClose }: BranchFormModalProps) {
  const form = useForm<BranchInput>({
    initialValues: branch ? toFormValues(branch) : EMPTY_BRANCH,
    validate: zod4Resolver(branchSchema),
  });
  const save = useFormMutation(form, {
    mutationFn: (values: BranchInput) => (branch ? branchApi.update(branch.id, values) : branchApi.create(values)),
    invalidateKeys: [branchKeys.all],
    successMessage: 'Đã lưu chi nhánh',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={branch ? 'Sửa chi nhánh' : 'Thêm chi nhánh'}
      size="lg"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <Grid>
        <Grid.Col span={{ base: 12, xs: 8 }}>
          <TextInput label="Tên chi nhánh" {...form.getInputProps('name')} />
        </Grid.Col>
        <Grid.Col span={{ base: 12, xs: 4 }}>
          <TextInput label="Mã" {...form.getInputProps('code')} />
        </Grid.Col>
        <Grid.Col span={12}>
          <TextInput label="Địa chỉ" {...form.getInputProps('address')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <TextInput label="Số điện thoại" type="tel" {...form.getInputProps('phone')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <Select
            label="Trạng thái"
            allowDeselect={false}
            data={[
              { value: 'ACTIVE', label: 'Đang hoạt động' },
              { value: 'INACTIVE', label: 'Ngừng hoạt động' },
            ]}
            {...form.getInputProps('status')}
          />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <TimeInput label="Giờ mở cửa" {...form.getInputProps('openTime')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <TimeInput label="Giờ đóng cửa" {...form.getInputProps('closeTime')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <MoneyInput label="Phí giao hàng" {...form.getInputProps('deliveryFee')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <TextInput label="Khu vực giao" placeholder="Ví dụ: Quận 1, Quận 3" {...form.getInputProps('deliveryArea')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <MoneyInput
            label="Đơn giao tối thiểu"
            description="Nhập 0 nếu không giới hạn"
            {...form.getInputProps('minDeliverySubtotal')}
          />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <MoneyInput
            label="Miễn phí giao từ"
            description="Bỏ trống nếu luôn tính phí"
            {...form.getInputProps('freeDeliverySubtotal')}
            value={form.values.freeDeliverySubtotal ?? ''}
            onChange={(value) => form.setFieldValue('freeDeliverySubtotal', value === '' ? null : Number(value))}
          />
        </Grid.Col>
        <Grid.Col span={12}>
          <Autocomplete
            label="Ngân hàng nhận chuyển khoản"
            description={
              form.values.bankName && !findBank(form.values.bankName)
                ? 'Ngân hàng này chưa có trong danh sách nên khách chỉ thấy số tài khoản, không có mã QR'
                : 'Chọn trong danh sách để khách quét mã QR. Bỏ trống nếu chi nhánh chưa nhận chuyển khoản'
            }
            data={BANK_NAMES}
            {...form.getInputProps('bankName')}
          />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <TextInput label="Số tài khoản" inputMode="numeric" {...form.getInputProps('bankAccountNumber')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <TextInput label="Tên chủ tài khoản" {...form.getInputProps('bankAccountName')} />
        </Grid.Col>
      </Grid>
    </FormModal>
  );
}
