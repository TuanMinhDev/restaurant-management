import { Checkbox, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { PERMISSION_GROUPS, type RoleDetail, type RoleInput, roleSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { roleApi } from '../api/role.api';
import { roleKeys } from '../api/role.keys';

interface RoleFormModalProps {
  role: RoleDetail | null;
  onClose: () => void;
}

export function RoleFormModal({ role, onClose }: RoleFormModalProps) {
  const form = useForm<RoleInput>({
    initialValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      permissions: role?.permissions ?? [],
    },
    validate: zod4Resolver(roleSchema),
  });
  const save = useFormMutation(form, {
    mutationFn: (values: RoleInput) => (role ? roleApi.update(role.id, values) : roleApi.create(values)),
    invalidateKeys: [roleKeys.all],
    successMessage: 'Đã lưu vai trò',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={role ? `Sửa vai trò ${role.name}` : 'Thêm vai trò'}
      size="xl"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={onClose}
    >
      <TextInput label="Tên vai trò" {...form.getInputProps('name')} />
      <TextInput label="Mô tả" {...form.getInputProps('description')} />
      <Checkbox.Group label="Quyền" {...form.getInputProps('permissions')}>
        <SimpleGrid cols={{ base: 1, xs: 2 }} mt="sm" spacing="lg">
          {PERMISSION_GROUPS.map(({ label, items }) => (
            <Stack key={label} gap="xs">
              <Text size="sm" fw={600}>
                {label}
              </Text>
              {items.map((item) => (
                <Checkbox key={item.code} value={item.code} label={item.label} />
              ))}
            </Stack>
          ))}
        </SimpleGrid>
      </Checkbox.Group>
    </FormModal>
  );
}
