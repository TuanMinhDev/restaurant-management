import { Button, Group, NumberInput, Paper, SimpleGrid, Stack, Text, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type KpiReview, kpiReviewSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { useWorkforceFormMutation, useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { kpiApi } from '../api/kpi.api';
import { describeTarget, formatMetric } from '../lib';

type KpiFormValues = {
  comment: string;
  goals: string;
  items: { id: number; actual: number | '' | null; note: string }[];
};

const toFormValues = ({ comment, goals, items }: KpiReview): KpiFormValues => ({
  comment: comment ?? '',
  goals: goals ?? '',
  items: items.map(({ id, metric, actual, note }) => ({
    id,
    actual: metric === 'MANUAL_SCORE' ? actual : null,
    note: note ?? '',
  })),
});

const toInput = ({ items, ...values }: KpiFormValues) => ({
  ...values,
  items: items.map(({ actual, ...item }) => ({ ...item, actual: actual === '' ? null : actual })),
});

export function KpiReviewForm({ review, onPublished }: { review: KpiReview; onPublished: () => void }) {
  const form = useForm<KpiFormValues>({
    initialValues: toFormValues(review),
    validate: (values) => zod4Resolver(kpiReviewSchema)(toInput(values)),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: KpiFormValues) => kpiApi.updateReview(review.id, toInput(values)),
    successMessage: 'Đã lưu phiếu KPI',
  });
  const publish = useWorkforceMutation({
    mutationFn: async (values: KpiFormValues) => {
      await kpiApi.updateReview(review.id, toInput(values));
      await kpiApi.publish(review.id);
    },
    successMessage: 'Đã công bố kết quả cho nhân viên',
    onSuccess: onPublished,
  });
  return (
    <form onSubmit={form.onSubmit((values) => save.mutate(values))} noValidate>
      <Stack>
        {review.items.map((item, index) => (
          <Paper key={item.id} p="sm">
            <Group justify="space-between" mb="xs">
              <Stack gap={0}>
                <Text size="sm" fw={600}>
                  {item.label}
                </Text>
                <Text size="xs" c="dimmed">
                  {describeTarget(item)}, trọng số {item.weight}%
                </Text>
              </Stack>
              <Text size="sm">{item.score === null ? 'Chưa có điểm' : `${item.score} điểm`}</Text>
            </Group>
            <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="xs">
              {item.metric === 'MANUAL_SCORE' ? (
                <NumberInput
                  label="Điểm quản lý chấm (0 đến 100)"
                  min={0}
                  max={100}
                  {...form.getInputProps(`items.${index}.actual`)}
                  value={form.values.items[index]?.actual ?? ''}
                />
              ) : (
                <TextInput label="Số liệu hệ thống" readOnly value={formatMetric(item.metric, item.actual)} />
              )}
              <TextInput label="Ghi chú" {...form.getInputProps(`items.${index}.note`)} />
            </SimpleGrid>
          </Paper>
        ))}
        <Textarea label="Nhận xét" autosize minRows={2} {...form.getInputProps('comment')} />
        <Textarea label="Mục tiêu tháng tới" autosize minRows={2} {...form.getInputProps('goals')} />
        <Group justify="flex-end" gap="xs">
          <Button type="submit" variant="default" loading={save.isPending}>
            Lưu nháp
          </Button>
          <Button loading={publish.isPending} onClick={() => form.onSubmit((values) => publish.mutate(values))()}>
            Lưu và công bố
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
