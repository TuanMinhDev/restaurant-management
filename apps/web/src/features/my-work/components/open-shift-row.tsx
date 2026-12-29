import { Button, Group } from '@mantine/core';
import type { OpenShift } from '@restaurant/shared';
import { TwoLineText } from '@/components/ui/two-line-text';
import { RegistrationStatusBadge } from '@/features/workforce/components/status-badges';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { myWorkApi } from '../api/my-work.api';

export function OpenShiftRow({ shift }: { shift: OpenShift }) {
  const { id, name, startTime, endTime, requirements, registrationCount, isRegistrationOpen, myRegistration } = shift;
  const register = useWorkforceMutation({
    mutationFn: () => myWorkApi.register(id, null),
    successMessage: `Đã đăng ký ${name}`,
  });
  const cancel = useWorkforceMutation({
    mutationFn: () => myWorkApi.cancelRegistration(id),
    successMessage: 'Đã bỏ đăng ký',
  });
  const needs = requirements.map(({ quantity, positionName }) => `${quantity} ${positionName}`).join(', ');
  const isAssigned = myRegistration?.status === 'ASSIGNED';
  return (
    <Group justify="space-between" wrap="nowrap">
      <TwoLineText
        title={`${name}, ${startTime} - ${endTime}`}
        description={[needs && `Cần ${needs}`, `${registrationCount} người đăng ký`].filter(Boolean).join('. ')}
      />
      <Group gap="xs" wrap="nowrap">
        {myRegistration && <RegistrationStatusBadge status={myRegistration.status} />}
        {isRegistrationOpen &&
          !isAssigned &&
          (myRegistration ? (
            <Button size="xs" variant="default" loading={cancel.isPending} onClick={() => cancel.mutate()}>
              Bỏ
            </Button>
          ) : (
            <Button size="xs" loading={register.isPending} onClick={() => register.mutate()}>
              Đăng ký
            </Button>
          ))}
      </Group>
    </Group>
  );
}
