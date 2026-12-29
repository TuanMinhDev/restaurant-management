import { NumberInput, Select, SimpleGrid, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  KPI_METRICS,
  KPI_METRIC_INFO,
  type KpiCriterion,
  type KpiMetric,
  type KpiTemplate,
  kpiTemplateSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { LineEditor } from '@/components/ui/line-editor';
import { MoneyInput } from '@/components/ui/money-input';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { createUuid } from '@/lib/create-uuid';
import { kpiApi } from '../api/kpi.api';

type TemplateFormValues = { bonusAmount: number; criteria: (KpiCriterion & { key: string })[] };

const metricOptions = KPI_METRICS.map((metric) => ({ value: metric, label: KPI_METRIC_INFO[metric].label }));

const createCriterion = (metric: KpiMetric = 'MANUAL_SCORE'): TemplateFormValues['criteria'][number] => ({
  key: createUuid(),
  metric,
  label: KPI_METRIC_INFO[metric].label,
  weight: 10,
  target: 100,
});

export function KpiTemplateModal({ template, onClose }: { template: KpiTemplate; onClose: () => void }) {
  const form = useForm<TemplateFormValues>({
    initialValues: {
      bonusAmount: template.bonusAmount,
      criteria: template.criteria.length
        ? template.criteria.map((criterion) => ({ ...criterion, key: createUuid() }))
        : [createCriterion('ATTENDANCE_RATE')],
    },
    validate: zod4Resolver(kpiTemplateSchema),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: TemplateFormValues) => kpiApi.saveTemplate(template.position.id, values),
    successMessage: 'Đã lưu mẫu KPI',
    onSuccess: onClose,
  });
  const totalWeight = form.values.criteria.reduce((sum, { weight }) => sum + (Number(weight) || 0), 0);
  const selectMetric = (index: number, metric: KpiMetric) => {
    form.setFieldValue(`criteria.${index}.metric`, metric);
    form.setFieldValue(`criteria.${index}.label`, KPI_METRIC_INFO[metric].label);
  };
  return (
    <FormModal
      title={`Mẫu KPI ${template.position.name}`}
      size="xl"
      submitLabel="Lưu phiên bản mới"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <MoneyInput
        label="Thưởng KPI tối đa mỗi tháng"
        description="Hạng A nhận 100%, hạng B nhận 70%, hạng C và D không có thưởng"
        {...form.getInputProps('bonusAmount')}
      />
      <LineEditor
        label="Tiêu chí"
        lines={form.values.criteria}
        addLabel="Thêm tiêu chí"
        error={form.errors.criteria}
        onAdd={() => form.insertListItem('criteria', createCriterion())}
        onRemove={(index) => form.removeListItem('criteria', index)}
      >
        {({ metric }, index) => (
          <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="xs">
            <Select
              label="Chỉ số"
              allowDeselect={false}
              data={metricOptions}
              {...form.getInputProps(`criteria.${index}.metric`)}
              onChange={(value) => value && selectMetric(index, value as KpiMetric)}
            />
            <TextInput label="Tên hiển thị" {...form.getInputProps(`criteria.${index}.label`)} />
            <NumberInput
              label="Trọng số"
              suffix="%"
              min={1}
              max={100}
              hideControls
              {...form.getInputProps(`criteria.${index}.weight`)}
            />
            <NumberInput
              label={KPI_METRIC_INFO[metric].isLowerBetter ? 'Tối đa' : 'Mục tiêu'}
              suffix={` ${KPI_METRIC_INFO[metric].unit}`}
              thousandSeparator="."
              decimalSeparator=","
              min={0}
              hideControls
              {...form.getInputProps(`criteria.${index}.target`)}
            />
          </SimpleGrid>
        )}
      </LineEditor>
      <Text size="sm" fw={600} c={totalWeight === 100 ? 'leaf.7' : 'red'}>
        Tổng trọng số {totalWeight}%
      </Text>
    </FormModal>
  );
}
