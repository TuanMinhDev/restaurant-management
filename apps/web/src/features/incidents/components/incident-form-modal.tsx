import { Select, SimpleGrid, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  INCIDENT_KIND_LABELS,
  INCIDENT_SEVERITY_LABELS,
  type IncidentKind,
  type IncidentSeverity,
  incidentSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateTimeInput } from '@/components/ui/date-time-input';
import { FormModal } from '@/components/ui/form-modal';
import { useAssetOptions } from '@/features/assets/hooks/use-assets';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { labelsToOptions, toOptions } from '@/lib/to-options';
import { incidentApi } from '../api/incident.api';

type IncidentFormValues = {
  branchId: number;
  assetId: string | null;
  kind: IncidentKind;
  severity: IncidentSeverity;
  title: string;
  description: string;
  occurredAt: string;
};

export function IncidentFormModal({ branchId, onClose }: { branchId: number; onClose: () => void }) {
  const { data: assets = [] } = useAssetOptions(branchId);
  const form = useForm<IncidentFormValues>({
    initialValues: {
      branchId,
      assetId: null,
      kind: 'EQUIPMENT',
      severity: 'MINOR',
      title: '',
      description: '',
      occurredAt: new Date().toISOString(),
    },
    validate: zod4Resolver(incidentSchema),
  });
  const isEquipment = form.values.kind === 'EQUIPMENT';
  const report = useServiceFormMutation(form, {
    mutationFn: async (values: IncidentFormValues) => {
      await incidentApi.report({ ...values, assetId: isEquipment ? values.assetId : null });
    },
    successMessage: 'Đã báo sự cố',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Báo sự cố"
      submitLabel="Báo sự cố"
      isSubmitting={report.isPending}
      onSubmit={form.onSubmit((values) => report.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Chuyện gì xảy ra" data-autofocus {...form.getInputProps('title')} />
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label="Loại"
          allowDeselect={false}
          data={labelsToOptions(INCIDENT_KIND_LABELS)}
          {...form.getInputProps('kind')}
        />
        <Select
          label="Mức độ"
          description={form.values.severity === 'CRITICAL' ? 'Báo ngay cho quản lý và admin' : undefined}
          allowDeselect={false}
          data={labelsToOptions(INCIDENT_SEVERITY_LABELS)}
          {...form.getInputProps('severity')}
        />
        <DateTimeInput label="Lúc" {...form.getInputProps('occurredAt')} />
        {isEquipment && (
          <Select
            label="Thiết bị"
            placeholder="Chọn nếu có"
            clearable
            searchable
            data={toOptions(assets)}
            {...form.getInputProps('assetId')}
          />
        )}
      </SimpleGrid>
      <Textarea label="Chi tiết" autosize minRows={3} {...form.getInputProps('description')} />
    </FormModal>
  );
}
