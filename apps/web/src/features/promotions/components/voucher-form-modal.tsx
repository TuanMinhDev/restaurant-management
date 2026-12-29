import { NumberInput, Select, SimpleGrid, Stack, Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  type LoyaltyTier,
  type ManagedVoucher,
  ORDER_TYPE_LABELS,
  type OrderType,
  VOUCHER_KIND_LABELS,
  type VoucherKind,
  addDays,
  getStoreDate,
  voucherSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateInput } from '@/components/ui/date-input';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useBranches } from '@/features/branches/hooks/use-branches';
import { TIER_LABELS } from '@/features/customers/components/tier-badge';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions, toOptions } from '@/lib/to-options';
import { promotionApi } from '../api/promotion.api';

type VoucherFormValues = {
  code: string;
  name: string;
  kind: VoucherKind;
  value: number;
  maxDiscount: number | null;
  minSubtotal: number;
  branchId: string | null;
  orderType: OrderType | null;
  minTier: LoyaltyTier;
  isFirstOrder: boolean;
  isPublic: boolean;
  isActive: boolean;
  startsOn: string;
  endsOn: string;
  usageLimit: number | null;
  perCustomerLimit: number;
};

const VALID_DAYS = 30;

const getInitialValues = (voucher: ManagedVoucher | null): VoucherFormValues => ({
  code: voucher?.code ?? '',
  name: voucher?.name ?? '',
  kind: voucher?.kind ?? 'PERCENT',
  value: voucher?.value ?? 10,
  maxDiscount: voucher?.maxDiscount ?? null,
  minSubtotal: voucher?.minSubtotal ?? 0,
  branchId: voucher?.branch ? String(voucher.branch.id) : null,
  orderType: voucher?.orderType ?? null,
  minTier: voucher?.minTier ?? 'MEMBER',
  isFirstOrder: voucher?.isFirstOrder ?? false,
  isPublic: voucher?.isPublic ?? true,
  isActive: voucher?.isActive ?? true,
  startsOn: voucher?.startsOn ?? getStoreDate(),
  endsOn: voucher?.endsOn ?? addDays(getStoreDate(), VALID_DAYS),
  usageLimit: voucher?.usageLimit ?? null,
  perCustomerLimit: voucher?.perCustomerLimit ?? 1,
});

export function VoucherFormModal({ voucher, onClose }: { voucher: ManagedVoucher | null; onClose: () => void }) {
  const { data: branches = [] } = useBranches();
  const form = useForm<VoucherFormValues>({
    initialValues: getInitialValues(voucher),
    validate: zod4Resolver(voucherSchema),
  });
  const save = useServiceFormMutation(form, {
    mutationFn: async (values: VoucherFormValues) => {
      const input = {
        ...values,
        value: values.kind === 'FREE_SHIP' ? 0 : values.value,
        maxDiscount: values.kind === 'PERCENT' ? values.maxDiscount || null : null,
        usageLimit: values.usageLimit || null,
      };
      await (voucher ? promotionApi.updateVoucher(voucher.id, input) : promotionApi.createVoucher(input));
    },
    successMessage: 'Đã lưu mã giảm giá',
    onSuccess: onClose,
  });
  const { kind } = form.values;
  return (
    <FormModal
      title={voucher ? `Sửa mã ${voucher.code}` : 'Thêm mã giảm giá'}
      size="lg"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <TextInput label="Mã" placeholder="GIAM10" readOnly={Boolean(voucher)} {...form.getInputProps('code')} />
        <TextInput label="Tên chương trình" {...form.getInputProps('name')} />
        <Select
          label="Cách giảm"
          allowDeselect={false}
          data={labelsToOptions(VOUCHER_KIND_LABELS)}
          {...form.getInputProps('kind')}
        />
        {kind === 'PERCENT' && (
          <NumberInput label="Phần trăm giảm" suffix="%" min={1} max={100} {...form.getInputProps('value')} />
        )}
        {kind === 'AMOUNT' && <MoneyInput label="Số tiền giảm" {...form.getInputProps('value')} />}
        {kind === 'PERCENT' && (
          <MoneyInput label="Giảm tối đa" placeholder="Không giới hạn" {...form.getInputProps('maxDiscount')} />
        )}
        <MoneyInput label="Đơn tối thiểu" {...form.getInputProps('minSubtotal')} />
        <DateInput label="Từ ngày" {...form.getInputProps('startsOn')} />
        <DateInput label="Đến hết ngày" {...form.getInputProps('endsOn')} />
        <Select
          label="Chi nhánh"
          placeholder="Mọi chi nhánh"
          clearable
          data={toOptions(branches)}
          {...form.getInputProps('branchId')}
        />
        <Select
          label="Hình thức"
          placeholder="Mọi hình thức"
          clearable
          data={labelsToOptions(ORDER_TYPE_LABELS)}
          {...form.getInputProps('orderType')}
        />
        <Select
          label="Hạng thấp nhất"
          allowDeselect={false}
          data={labelsToOptions(TIER_LABELS)}
          {...form.getInputProps('minTier')}
        />
        <NumberInput label="Mỗi khách dùng tối đa" suffix=" lần" min={1} {...form.getInputProps('perCustomerLimit')} />
        <NumberInput
          label="Tổng lượt dùng"
          placeholder="Không giới hạn"
          min={1}
          {...form.getInputProps('usageLimit')}
          value={form.values.usageLimit ?? ''}
          onChange={(value) => form.setFieldValue('usageLimit', Number(value) || null)}
        />
      </SimpleGrid>
      <Stack gap="xs">
        <Switch label="Chỉ cho đơn đầu tiên" {...form.getInputProps('isFirstOrder', { type: 'checkbox' })} />
        <Switch label="Hiện trong danh sách mã của khách" {...form.getInputProps('isPublic', { type: 'checkbox' })} />
        <Switch label="Đang chạy" {...form.getInputProps('isActive', { type: 'checkbox' })} />
      </Stack>
    </FormModal>
  );
}
