import { Button, Paper, PasswordInput, Stack, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type ChangePasswordInput, changePasswordSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { authApi } from '@/features/auth/api/auth.api';
import { useFormMutation } from '@/hooks/use-form-mutation';

export function PasswordForm() {
  const form = useForm<ChangePasswordInput>({
    initialValues: { currentPassword: '', newPassword: '' },
    validate: zod4Resolver(changePasswordSchema),
  });
  const save = useFormMutation(form, {
    mutationFn: authApi.changePassword,
    successMessage: 'Đã đổi mật khẩu, các thiết bị khác đã bị đăng xuất',
    onSuccess: form.reset,
  });
  return (
    <Paper p="md" component="form" onSubmit={form.onSubmit((values) => save.mutate(values))} noValidate>
      <Stack>
        <Title order={2} fz={18}>
          Đổi mật khẩu
        </Title>
        <PasswordInput
          label="Mật khẩu hiện tại"
          autoComplete="current-password"
          {...form.getInputProps('currentPassword')}
        />
        <PasswordInput
          label="Mật khẩu mới"
          description="Ít nhất 8 ký tự, có chữ và số"
          autoComplete="new-password"
          {...form.getInputProps('newPassword')}
        />
        <Button type="submit" loading={save.isPending} w="fit-content">
          Đổi mật khẩu
        </Button>
      </Stack>
    </Paper>
  );
}
