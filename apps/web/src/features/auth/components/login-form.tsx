'use client';

import { Button, PasswordInput, Stack, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { loginSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { ROUTES } from '@/config/routes';
import { authApi } from '../api/auth.api';
import { useAuthSubmit } from '../hooks/use-auth-submit';
import { AuthCard } from './auth-card';

export function LoginForm() {
  const form = useForm({ initialValues: { phone: '', password: '' }, validate: zod4Resolver(loginSchema) });
  const login = useAuthSubmit(form, authApi.login);
  return (
    <AuthCard title="Đăng nhập" prompt="Chưa có tài khoản?" linkLabel="Đăng ký" linkHref={ROUTES.register}>
      <form onSubmit={form.onSubmit((values) => login.mutate(values))} noValidate>
        <Stack>
          <TextInput label="Số điện thoại" type="tel" autoComplete="tel" {...form.getInputProps('phone')} />
          <PasswordInput label="Mật khẩu" autoComplete="current-password" {...form.getInputProps('password')} />
          <Button type="submit" loading={login.isPending}>
            Đăng nhập
          </Button>
        </Stack>
      </form>
    </AuthCard>
  );
}
