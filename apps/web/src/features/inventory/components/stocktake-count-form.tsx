import { Alert, Button, Group, Paper, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { PERMISSIONS, type StocktakeCountInput, type StocktakeDetail, stocktakeCountSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { QuantityInput } from '@/components/ui/quantity-input';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { stockDocumentApi } from '../api/inventory.api';
import { useInventoryFormMutation } from '../hooks/use-inventory-mutation';
import { StocktakeCancelButton } from './stocktake-cancel-button';

type CountFormValues = { items: { itemId: number; countedQuantity: number | ''; reason: string }[] };

const toInput = ({ items }: CountFormValues): StocktakeCountInput => ({
  items: items.map((line) => ({ ...line, countedQuantity: line.countedQuantity === '' ? null : line.countedQuantity })),
});

interface StocktakeCountFormProps {
  stocktake: StocktakeDetail;
  onClose: () => void;
}

export function StocktakeCountForm({ stocktake, onClose }: StocktakeCountFormProps) {
  const canCancel = usePermissions().can(PERMISSIONS.INVENTORY_APPROVE);
  const validateCounts = zod4Resolver(stocktakeCountSchema);
  const form = useForm<CountFormValues>({
    initialValues: {
      items: stocktake.items.map(({ item, countedQuantity, reason }) => ({
        itemId: item.id,
        countedQuantity: countedQuantity ?? '',
        reason: reason ?? '',
      })),
    },
    validate: (values) => validateCounts(toInput(values)),
  });
  const save = useInventoryFormMutation(form, {
    mutationFn: (values: CountFormValues) => stockDocumentApi.saveCounts(stocktake.id, toInput(values)),
    successMessage: 'Đã lưu số đếm',
  });
  const submit = useInventoryFormMutation(form, {
    mutationFn: async (values: CountFormValues) => {
      await stockDocumentApi.saveCounts(stocktake.id, toInput(values));
      await stockDocumentApi.submitStocktake(stocktake.id);
    },
    successMessage: 'Đã gửi kết quả kiểm kê',
    onSuccess: onClose,
  });
  const isBusy = save.isPending || submit.isPending;
  const countedCount = form.values.items.filter(({ countedQuantity }) => countedQuantity !== '').length;
  return (
    <form onSubmit={form.onSubmit((values) => submit.mutate(values))} noValidate>
      <Stack>
        {stocktake.reviewNote && (
          <Alert color="turmeric" title="Quản lý yêu cầu đếm lại">
            {stocktake.reviewNote}
          </Alert>
        )}
        <Text size="sm" c="dimmed">
          Nhập số đếm thực tế. Mặt hàng lệch so với hệ thống cần ghi nguyên nhân khi gửi.
        </Text>
        {stocktake.items.map(({ item }, index) => (
          <Paper key={item.id} p="sm">
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="xs">
              <Text size="sm" fw={500}>
                {item.name}
              </Text>
              <QuantityInput
                aria-label={`Số đếm ${item.name}`}
                placeholder="Số đếm"
                suffix={` ${item.unit}`}
                {...form.getInputProps(`items.${index}.countedQuantity`)}
              />
              <TextInput
                aria-label={`Nguyên nhân lệch ${item.name}`}
                placeholder="Nguyên nhân nếu lệch"
                {...form.getInputProps(`items.${index}.reason`)}
              />
            </SimpleGrid>
          </Paper>
        ))}
        <Group justify="space-between">
          <Text size="sm">
            Đã đếm {countedCount}/{stocktake.itemCount} mặt hàng
          </Text>
          <Group gap="xs">
            {canCancel && <StocktakeCancelButton stocktakeId={stocktake.id} onDone={onClose} />}
            <Button
              variant="default"
              loading={save.isPending}
              disabled={isBusy}
              onClick={() => form.validate().hasErrors || save.mutate(form.values)}
            >
              Lưu tạm
            </Button>
            <Button type="submit" loading={submit.isPending} disabled={isBusy || countedCount < stocktake.itemCount}>
              Gửi kết quả
            </Button>
          </Group>
        </Group>
      </Stack>
    </form>
  );
}
