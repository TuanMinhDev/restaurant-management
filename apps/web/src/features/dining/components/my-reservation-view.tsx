'use client';

import { Button, Container, Group, Paper, Select, Stack, Text } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  ACTIVE_RESERVATION_STATUSES,
  type CurrentUser,
  type Reservation,
  customerReservationSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { ReasonModal } from '@/components/ui/reason-modal';
import { Section } from '@/components/ui/section';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { usePublicBranches } from '@/features/branches/hooks/use-branches';
import { useServiceFormMutation, useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { formatDateTime } from '@/lib/format-date';
import { toOptions } from '@/lib/to-options';
import { diningApi } from '../api/dining.api';
import { useMyReservations } from '../hooks/use-dining';
import { ReservationFields, type ReservationFormValues } from './reservation-fields';
import { ReservationStatusBadge } from './reservation-status-badge';

function ReservationRequestForm({ user }: { user: CurrentUser }) {
  const { data: branches = [] } = usePublicBranches();
  const form = useForm<ReservationFormValues>({
    initialValues: {
      branchId: '',
      customerName: user.fullName,
      customerPhone: user.phone,
      guests: 2,
      startsAt: '',
      note: '',
    },
    validate: zod4Resolver(customerReservationSchema),
  });
  const request = useServiceFormMutation(form, {
    mutationFn: async (values: ReservationFormValues) => {
      await diningApi.requestReservation(values);
    },
    successMessage: 'Đã gửi. Cửa hàng sẽ xác nhận và báo lại cho bạn.',
    onSuccess: () => form.reset(),
  });
  return (
    <Section title="Đặt bàn mới">
      <form onSubmit={form.onSubmit((values) => request.mutate(values))} noValidate>
        <Stack>
          <Select
            label="Chi nhánh"
            placeholder="Chọn chi nhánh"
            data={toOptions(branches)}
            {...form.getInputProps('branchId')}
          />
          <ReservationFields form={form} />
          <Button type="submit" loading={request.isPending}>
            Gửi yêu cầu
          </Button>
        </Stack>
      </form>
    </Section>
  );
}

function MyReservation({ reservation }: { reservation: Reservation }) {
  const [isCancelling, setIsCancelling] = useState(false);
  const cancel = useServiceMutation({
    mutationFn: (reason: string) => diningApi.cancelReservation(reservation.id, reason),
    successMessage: 'Đã hủy đặt bàn',
    onSuccess: () => setIsCancelling(false),
  });
  const { branch, startsAt, guests, table, status, note, cancelReason } = reservation;
  return (
    <Paper p="md">
      <Group justify="space-between" align="flex-start">
        <Stack gap={2}>
          <Text fw={600}>{formatDateTime(startsAt)}</Text>
          <Text size="sm">
            {branch.name}, {guests} khách{table && `, bàn ${table.name}`}
          </Text>
          {(cancelReason ?? note) && (
            <Text size="sm" c="dimmed">
              {cancelReason ?? note}
            </Text>
          )}
        </Stack>
        <Stack gap="xs" align="flex-end">
          <ReservationStatusBadge status={status} />
          {ACTIVE_RESERVATION_STATUSES.includes(status) && (
            <Button size="xs" variant="subtle" color="red" onClick={() => setIsCancelling(true)}>
              Hủy đặt bàn
            </Button>
          )}
        </Stack>
      </Group>
      {isCancelling && (
        <ReasonModal
          title="Hủy đặt bàn"
          submitLabel="Hủy đặt bàn"
          isSubmitting={cancel.isPending}
          onSubmit={cancel.mutate}
          onClose={() => setIsCancelling(false)}
        />
      )}
    </Paper>
  );
}

export function MyReservationView() {
  const { data: user } = useCurrentUser();
  const query = useMyReservations();
  if (!user) return null;
  return (
    <Container size="sm" py="xl">
      <PageHeader title="Đặt bàn" />
      <Stack>
        <ReservationRequestForm user={user} />
        <QueryState query={query}>
          {(reservations) =>
            reservations.length === 0 ? (
              <EmptyState title="Bạn chưa đặt bàn lần nào" />
            ) : (
              reservations.map((reservation) => <MyReservation key={reservation.id} reservation={reservation} />)
            )
          }
        </QueryState>
      </Stack>
    </Container>
  );
}
