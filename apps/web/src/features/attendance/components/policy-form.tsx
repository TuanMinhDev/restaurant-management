import { Button, NumberInput, Paper, SimpleGrid, Stack, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type AttendancePolicyInput, attendancePolicySchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { attendanceApi } from '../api/attendance.api';

interface PolicyFormProps {
  branchId: number;
  policy: AttendancePolicyInput;
}

export function PolicyForm({ branchId, policy }: PolicyFormProps) {
  const form = useForm<AttendancePolicyInput>({
    initialValues: policy,
    validate: zod4Resolver(attendancePolicySchema),
  });
  const save = useWorkforceFormMutation(form, {
    mutationFn: (values: AttendancePolicyInput) => attendanceApi.updatePolicy(branchId, values),
    successMessage: 'Đã lưu quy định',
  });
  return (
    <Paper p="lg" component="form" onSubmit={form.onSubmit((values) => save.mutate(values))}>
      <Stack>
        <Title order={2} fz={16}>
          Quy định giờ công
        </Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <NumberInput
            label="Cho vào ca sớm"
            description="Số phút trước giờ bắt đầu"
            suffix=" phút"
            min={0}
            max={180}
            allowDecimal={false}
            {...form.getInputProps('earlyCheckInMinutes')}
          />
          <NumberInput
            label="Không tính trễ, về sớm trong"
            description="Quá mức này thì tính đủ số phút"
            suffix=" phút"
            min={0}
            max={60}
            allowDecimal={false}
            {...form.getInputProps('lateGraceMinutes')}
          />
        </SimpleGrid>
        <Button type="submit" loading={save.isPending} style={{ alignSelf: 'flex-start' }}>
          Lưu quy định
        </Button>
      </Stack>
    </Paper>
  );
}
