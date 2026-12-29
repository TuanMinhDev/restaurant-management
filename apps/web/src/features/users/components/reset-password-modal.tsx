import { PasswordInput, Text } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type ResetPasswordInput, type UserSummary, resetPasswordSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { userApi } from '../api/user.api';

interface ResetPasswordModalProps {
  user: UserSummary;
  onClose: () => void;
}

export function ResetPasswordModal({ user, onClose }: ResetPasswordModalProps) {
  const form = useForm<ResetPasswordInput>({
    initialValues: { password: '' },
    validate: zod4Resolver(resetPasswordSchema),
  });
  const reset = useFormMutation(form, {
    mutationFn: (values: ResetPasswordInput) => userApi.resetPassword(user.id, values),
    successMessage: 'Đã đặt lại mật khẩu',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Đặt lại mật khẩu"
      isSubmitting={reset.isPending}
      onSubmit={form.onSubmit((values) => reset.mutate(values))}
      onClose={onClose}
    >
      <Text size="sm">{user.fullName} sẽ bị đăng xuất khỏi mọi thiết bị.</Text>
      <PasswordInput
        label="Mật khẩu mới"
        description="Ít nhất 8 ký tự, có chữ và số"
        autoComplete="new-password"
        data-autofocus
        {...form.getInputProps('password')}
      />
    </FormModal>
  );
}
