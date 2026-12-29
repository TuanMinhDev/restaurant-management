'use client';

import { Button, PasswordInput, Stack, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { registerSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { ROUTES } from '@/config/routes';
import { authApi } from '../api/auth.api';
import { useAuthSubmit } from '../hooks/use-auth-submit';
import { AuthCard } from './auth-card';

export function RegisterForm() {
  const form = useForm({
    initialValues: { fullName: '', phone: '', email: '', password: '', confirmPassword: '' },
    validate: zod4Resolver(registerSchema),
  });
  const register = useAuthSubmit(form, authApi.register);
  return (
    <AuthCard title="Tạo tài khoản" prompt="Đã có tài khoản?" linkLabel="Đăng nhập" linkHref={ROUTES.login}>
      <form onSubmit={form.onSubmit((values) => register.mutate(values))} noValidate>
        <Stack>
          <TextInput label="Họ và tên" autoComplete="name" {...form.getInputProps('fullName')} />
          <TextInput label="Số điện thoại" type="tel" autoComplete="tel" {...form.getInputProps('phone')} />
          <TextInput label="Email" type="email" autoComplete="email" {...form.getInputProps('email')} />
          <PasswordInput
            label="Mật khẩu"
            description="Ít nhất 8 ký tự, có chữ và số"
            autoComplete="new-password"
            {...form.getInputProps('password')}
          />
          <PasswordInput
            label="Nhập lại mật khẩu"
            autoComplete="new-password"
            {...form.getInputProps('confirmPassword')}
          />
          <Button type="submit" loading={register.isPending}>
            Tạo tài khoản
          </Button>
        </Stack>
      </form>
    </AuthCard>
  );
}
