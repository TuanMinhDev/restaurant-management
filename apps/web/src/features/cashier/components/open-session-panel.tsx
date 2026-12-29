import { Button, Paper, Stack, Text, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { openCashSessionSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { MoneyInput } from '@/components/ui/money-input';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { cashierApi } from '../api/cashier.api';

export function OpenSessionPanel({ branchId }: { branchId: number }) {
  const form = useForm({
    initialValues: { branchId, openingFloat: 0 },
    validate: zod4Resolver(openCashSessionSchema),
  });
  const open = useServiceFormMutation(form, {
    mutationFn: (values: { branchId: number; openingFloat: number }) => cashierApi.open(values),
    successMessage: 'Đã mở ca tiền',
  });
  return (
    <Paper p="lg" maw={440}>
      <form onSubmit={form.onSubmit((values) => open.mutate(values))} noValidate>
        <Stack>
          <div>
            <Title order={2} fz={18}>
              Mở ca tiền
            </Title>
            <Text size="sm" c="dimmed" mt={4}>
              Đếm tiền có sẵn trong két rồi nhập vào đây. Mỗi người thu có một ca riêng.
            </Text>
          </div>
          <MoneyInput label="Tiền đầu ca" {...form.getInputProps('openingFloat')} />
          <Button type="submit" loading={open.isPending}>
            Mở ca
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}
