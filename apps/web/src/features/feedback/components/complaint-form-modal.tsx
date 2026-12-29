import { Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { COMPLAINT_KIND_LABELS, type ComplaintKind, staffComplaintSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions } from '@/lib/to-options';
import { feedbackApi } from '../api/feedback.api';

type ComplaintFormValues = {
  branchId: number;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  kind: ComplaintKind;
  description: string;
};

interface ComplaintFormModalProps {
  branchId: number;
  order?: { code: string; customerName: string; customerPhone: string | null };
  onClose: () => void;
}

export function ComplaintFormModal({ branchId, order, onClose }: ComplaintFormModalProps) {
  const form = useForm<ComplaintFormValues>({
    initialValues: {
      branchId,
      orderCode: order?.code ?? '',
      customerName: order?.customerName ?? '',
      customerPhone: order?.customerPhone ?? '',
      kind: 'FOOD',
      description: '',
    },
    validate: zod4Resolver(staffComplaintSchema),
  });
  const record = useServiceFormMutation(form, {
    mutationFn: async (values: ComplaintFormValues) => {
      await feedbackApi.recordComplaint(values);
    },
    successMessage: 'Đã ghi khiếu nại',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Ghi khiếu nại của khách"
      isSubmitting={record.isPending}
      onSubmit={form.onSubmit((values) => record.mutate(values))}
      onClose={onClose}
    >
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <TextInput label="Tên khách" {...form.getInputProps('customerName')} />
        <TextInput label="Số điện thoại" type="tel" {...form.getInputProps('customerPhone')} />
        <TextInput label="Mã đơn" placeholder="Nếu có" {...form.getInputProps('orderCode')} />
        <Select
          label="Về việc"
          allowDeselect={false}
          data={labelsToOptions(COMPLAINT_KIND_LABELS)}
          {...form.getInputProps('kind')}
        />
      </SimpleGrid>
      <Textarea label="Nội dung" autosize minRows={3} data-autofocus {...form.getInputProps('description')} />
    </FormModal>
  );
}
