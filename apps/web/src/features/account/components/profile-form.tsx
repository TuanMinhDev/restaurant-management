import { Button, Divider, Paper, Select, Stack, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  BIRTHDAY_GIFT,
  type CurrentUser,
  GENDERS,
  GENDER_LABELS,
  type UpdateProfileInput,
  formatCurrency,
  updateProfileSchema,
} from '@restaurant/shared';
import { IconLock } from '@tabler/icons-react';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DateInput } from '@/components/ui/date-input';
import { authApi } from '@/features/auth/api/auth.api';
import { authKeys } from '@/features/auth/api/auth.keys';
import { loyaltyKeys, myVoucherKeys } from '@/features/service/api/service.keys';
import { useFormMutation } from '@/hooks/use-form-mutation';

const GENDER_OPTIONS = GENDERS.map((value) => ({ value, label: GENDER_LABELS[value] }));

export function ProfileForm({ user }: { user: CurrentUser }) {
  const form = useForm<UpdateProfileInput>({
    initialValues: {
      fullName: user.fullName,
      email: user.email ?? '',
      gender: user.gender,
      birthday: user.birthday ?? '',
    },
    validate: zod4Resolver(updateProfileSchema),
  });
  const save = useFormMutation(form, {
    mutationFn: authApi.updateProfile,
    invalidateKeys: [authKeys.all, loyaltyKeys.all, myVoucherKeys.all],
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
        <Divider
          labelPosition="left"
          label={
            <>
              <IconLock size={14} />
              <Text span size="sm" fw={600} ml={6}>
                Thông tin riêng tư
              </Text>
            </>
          }
        />
        <Text size="sm" c="dimmed">
          Không bắt buộc. Chỉ bạn và cửa hàng xem được, dùng để gửi ưu đãi hợp với bạn.
        </Text>
        <Select
          label="Giới tính"
          placeholder="Chưa chọn"
          data={GENDER_OPTIONS}
          clearable
          {...form.getInputProps('gender')}
        />
        <DateInput
          label="Ngày sinh"
          description={
            user.birthday
              ? 'Ngày sinh đã lưu. Muốn sửa, hãy nhờ cửa hàng.'
              : `Tháng sinh nhật bạn nhận mã giảm ${BIRTHDAY_GIFT.percent}%, tối đa ${formatCurrency(BIRTHDAY_GIFT.maxDiscount)}. Chỉ đặt được một lần.`
          }
          disabled={Boolean(user.birthday)}
          maxDate={new Date()}
          {...form.getInputProps('birthday')}
        />
        <Button type="submit" loading={save.isPending} w="fit-content">
          Lưu
        </Button>
      </Stack>
    </Paper>
  );
}
