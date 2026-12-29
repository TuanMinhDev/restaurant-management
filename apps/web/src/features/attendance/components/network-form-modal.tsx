import { TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type NetworkInput, networkSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { attendanceApi } from '../api/attendance.api';

interface NetworkFormModalProps {
  branchId: number;
  currentIp: string | null;
  onClose: () => void;
}

export function NetworkFormModal({ branchId, currentIp, onClose }: NetworkFormModalProps) {
  const form = useForm<NetworkInput>({
    initialValues: { address: currentIp ?? '', label: '' },
    validate: zod4Resolver(networkSchema),
  });
  const add = useWorkforceFormMutation(form, {
    mutationFn: (values: NetworkInput) => attendanceApi.addNetwork(branchId, values),
    successMessage: 'Đã thêm mạng',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Thêm mạng cửa hàng"
      submitLabel="Thêm"
      isSubmitting={add.isPending}
      onSubmit={form.onSubmit((values) => add.mutate(values))}
      onClose={onClose}
    >
      <TextInput
        label="Địa chỉ IP"
        description="Đã điền sẵn mạng bạn đang dùng. Chỉ giữ nguyên khi bạn đang ở quán."
        {...form.getInputProps('address')}
      />
      <TextInput label="Tên mạng" placeholder="Wifi quầy" {...form.getInputProps('label')} />
    </FormModal>
  );
}
