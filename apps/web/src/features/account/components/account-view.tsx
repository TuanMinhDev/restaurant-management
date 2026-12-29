'use client';

import { Container, Stack } from '@mantine/core';
import { PageHeader } from '@/components/layout/page-header';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { AddressPanel } from './address-panel';
import { PasswordForm } from './password-form';
import { ProfileForm } from './profile-form';

export function AccountView() {
  const { data: user } = useCurrentUser();
  if (!user) return null;
  return (
    <Container size="sm" py="xl">
      <PageHeader title="Tài khoản" />
      <Stack>
        <ProfileForm user={user} />
        <AddressPanel />
        <PasswordForm />
      </Stack>
    </Container>
  );
}
