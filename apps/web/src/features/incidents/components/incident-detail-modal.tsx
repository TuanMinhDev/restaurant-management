import { Button, Group, Modal, SimpleGrid, Stack, Text, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { INCIDENT_KIND_LABELS, type Incident, PERMISSIONS, incidentResolveSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { DetailField } from '@/components/ui/detail-field';
import { useCurrentUser, usePermissions } from '@/features/auth/hooks/use-auth';
import { AssigneeSelect } from '@/features/employees/components/assignee-select';
import { useServiceFormMutation, useServiceMutation } from '@/features/service/hooks/use-service-mutation';
import { formatDateTime } from '@/lib/format-date';
import { incidentApi } from '../api/incident.api';
import { IncidentSeverityBadge, IncidentStatusBadge } from './incident-badges';

function ResolveForm({ incidentId, onResolved }: { incidentId: number; onResolved: () => void }) {
  const form = useForm({ initialValues: { resolution: '' }, validate: zod4Resolver(incidentResolveSchema) });
  const resolve = useServiceFormMutation(form, {
    mutationFn: ({ resolution }: { resolution: string }) => incidentApi.resolve(incidentId, resolution),
    successMessage: 'Đã đóng sự cố',
    onSuccess: onResolved,
  });
  return (
    <form onSubmit={form.onSubmit((values) => resolve.mutate(values))} noValidate>
      <Stack>
        <Textarea label="Đã xử lý thế nào" autosize minRows={2} {...form.getInputProps('resolution')} />
        <Group justify="flex-end">
          <Button type="submit" loading={resolve.isPending}>
            Đã xử lý xong
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

export function IncidentDetailModal({ incident, onClose }: { incident: Incident; onClose: () => void }) {
  const { data: user } = useCurrentUser();
  const canManage = usePermissions().can(PERMISSIONS.INCIDENT_MANAGE);
  const isOpen = incident.status !== 'RESOLVED';
  const assign = useServiceMutation({
    mutationFn: (assigneeId: number) => incidentApi.assign(incident.id, assigneeId),
    successMessage: 'Đã giao người xử lý',
    onSuccess: onClose,
  });
  return (
    <Modal opened onClose={onClose} title={incident.title} size="lg">
      <Stack>
        <Group gap="xs">
          <IncidentStatusBadge status={incident.status} />
          <IncidentSeverityBadge status={incident.severity} />
        </Group>
        <Text>{incident.description}</Text>
        <SimpleGrid cols={{ base: 2, xs: 3 }}>
          <DetailField label="Loại" value={INCIDENT_KIND_LABELS[incident.kind]} />
          <DetailField label="Chi nhánh" value={incident.branch.name} />
          <DetailField label="Thiết bị" value={incident.asset?.name} />
          <DetailField label="Xảy ra lúc" value={formatDateTime(incident.occurredAt)} />
          <DetailField label="Người báo" value={incident.reporter.name} />
          {!(isOpen && canManage) && <DetailField label="Người xử lý" value={incident.assignee?.name} />}
        </SimpleGrid>
        {incident.resolution && <DetailField label="Đã xử lý" value={incident.resolution} />}
        {isOpen && canManage && (
          <AssigneeSelect
            label="Người xử lý"
            branchId={incident.branch.id}
            value={incident.assignee ? String(incident.assignee.id) : null}
            allowDeselect={false}
            disabled={assign.isPending}
            onChange={(value) => value && assign.mutate(Number(value))}
          />
        )}
        {isOpen && (canManage || incident.assignee?.id === user?.id) && (
          <ResolveForm incidentId={incident.id} onResolved={onClose} />
        )}
      </Stack>
    </Modal>
  );
}
