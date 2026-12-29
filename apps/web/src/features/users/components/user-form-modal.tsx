import { MultiSelect, PasswordInput, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type CreateUserInput, type UserSummary, createUserSchema, updateUserSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useBranches } from '@/features/branches/hooks/use-branches';
import { useRoleOptions } from '@/features/roles/hooks/use-roles';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { toOptions } from '@/lib/to-options';
import { userApi } from '../api/user.api';
import { userKeys } from '../api/user.keys';

type UserFormValues = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  roleIds: string[];
  branchIds: string[];
};

interface UserFormModalProps {
  user: UserSummary | null;
  onClose: () => void;
}

const toInput = ({ roleIds, branchIds, ...values }: UserFormValues): CreateUserInput => ({
  ...values,
  roleIds: roleIds.map(Number),
  branchIds: branchIds.map(Number),
});

export function UserFormModal({ user, onClose }: UserFormModalProps) {
  const { data: roles = [] } = useRoleOptions();
  const { data: branches = [] } = useBranches();
  const form = useForm<UserFormValues>({
    initialValues: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      email: user?.email ?? '',
      password: '',
      roleIds: user?.roles.map(({ id }) => String(id)) ?? [],
      branchIds: user?.branches.map(({ id }) => String(id)) ?? [],
    },
    validate: zod4Resolver(user ? updateUserSchema : createUserSchema),
  });
  const save = useFormMutation(form, {
    mutationFn: (values: UserFormValues) =>
      user ? userApi.update(user.id, toInput(values)) : userApi.create(toInput(values)),
    invalidateKeys: [userKeys.all],
    successMessage: 'Đã lưu tài khoản',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={user ? 'Sửa tài khoản' : 'Thêm tài khoản'}
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Họ và tên" {...form.getInputProps('fullName')} />
      <TextInput label="Số điện thoại" type="tel" {...form.getInputProps('phone')} />
      <TextInput label="Email" type="email" {...form.getInputProps('email')} />
      {!user && (
        <PasswordInput
          label="Mật khẩu"
          description="Ít nhất 8 ký tự, có chữ và số"
          autoComplete="new-password"
          {...form.getInputProps('password')}
        />
      )}
      <MultiSelect label="Vai trò" data={toOptions(roles)} {...form.getInputProps('roleIds')} />
      <MultiSelect
        label="Chi nhánh làm việc"
        description="Admin và khách hàng không cần chọn"
        data={toOptions(branches)}
        {...form.getInputProps('branchIds')}
      />
    </FormModal>
  );
}
