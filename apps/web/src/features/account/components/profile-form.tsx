import { Button, Paper, Stack, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type CurrentUser, type UpdateProfileInput, updateProfileSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { authApi } from '@/features/auth/api/auth.api';
import { authKeys } from '@/features/auth/api/auth.keys';
import { useFormMutation } from '@/hooks/use-form-mutation';

export function ProfileForm({ user }: { user: CurrentUser }) {
  const form = useForm<UpdateProfileInput>({
    initialValues: { fullName: user.fullName, email: user.email ?? '' },
    validate: zod4Resolver(updateProfileSchema),
  });
  const save = useFormMutation(form, {
    mutationFn: authApi.updateProfile,
    invalidateKeys: [authKeys.all],
    successMessage: 'Đã lưu thông tin',
  });
  return (
    <Paper p="md" component="form" onSubmit={form.onSubmit((values) => save.mutate(values))} noValidate>
      <Stack>
        <Title order={2} fz={18}>
          Thông tin cá nhân
        </Title>
        <TextInput label="Số điện thoại" value={user.phone} disabled />
        <TextInput label="Họ và tên" autoComplete="name" {...form.getInputProps('fullName')} />
        <TextInput label="Email" type="email" autoComplete="email" {...form.getInputProps('email')} />
        <Button type="submit" loading={save.isPending} w="fit-content">
          Lưu
        </Button>
      </Stack>
    </Paper>
  );
}
