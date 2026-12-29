import { Badge, Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { PayrollAdjustment, Payslip } from '@restaurant/shared';
import { useState } from 'react';
import { AddButton } from '@/components/ui/add-button';
import { type Column, DataTable } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryState } from '@/components/ui/query-state';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { useListParams } from '@/hooks/use-list-params';
import { payrollApi } from '../api/payroll.api';
import { useAdjustments, useMyPayslips } from '../hooks/use-payroll';
import { adjustmentColumns } from './adjustment-columns';
import { AdjustmentFormModal } from './adjustment-form-modal';
import { PayslipContent } from './payslip-content';

function PayslipCard({ payslip }: { payslip: Payslip }) {
  const acknowledge = useWorkforceMutation({
    mutationFn: () => payrollApi.acknowledgePayslip(payslip.id),
    successMessage: 'Đã xác nhận nhận lương',
  });
  return (
    <Paper p="md">
      <Group justify="space-between" mb="md">
        <Text fw={700}>
          Lương tháng {payslip.month.split('-').reverse().join('/')}, {payslip.branch.name}
        </Text>
        <Badge color={payslip.paidAt ? 'leaf' : 'blue'}>{payslip.paidAt ? 'Đã trả lương' : 'Chờ trả lương'}</Badge>
      </Group>
      <PayslipContent payslip={payslip} />
      {payslip.paidAt && !payslip.acknowledgedAt && (
        <Group justify="flex-end" mt="md">
          <Button loading={acknowledge.isPending} onClick={() => acknowledge.mutate()}>
            Tôi đã nhận lương
          </Button>
        </Group>
      )}
    </Paper>
  );
}

export function MySalaryPanel() {
  const { data: user } = useCurrentUser();
  const payslips = useMyPayslips();
  const { params, setPage } = useListParams({ scope: 'mine' as const });
  const adjustments = useAdjustments(params);
  const [isCreating, setIsCreating] = useState(false);
  const cancel = useWorkforceMutation({ mutationFn: payrollApi.cancelAdjustment, successMessage: 'Đã hủy' });
  const columns: Column<PayrollAdjustment>[] = [
    ...adjustmentColumns,
    {
      header: '',
      align: 'right',
      render: ({ id, status, createdBy }) =>
        status === 'PENDING' &&
        createdBy.id === user?.id && (
          <Button size="xs" variant="default" disabled={cancel.isPending} onClick={() => cancel.mutate(id)}>
            Hủy
          </Button>
        ),
    },
  ];
  return (
    <Stack>
      <QueryState query={payslips}>
        {(items) =>
          items.length ? (
            <Stack>
              {items.map((payslip) => (
                <PayslipCard key={payslip.id} payslip={payslip} />
              ))}
            </Stack>
          ) : (
            <Paper>
              <EmptyState title="Chưa có phiếu lương nào được duyệt" />
            </Paper>
          )
        }
      </QueryState>
      <Group justify="space-between" mt="md">
        <Title order={2} fz={16}>
          Tạm ứng, thưởng và khấu trừ
        </Title>
        <AddButton onClick={() => setIsCreating(true)}>Gửi yêu cầu</AddButton>
      </Group>
      <DataTable
        query={adjustments}
        columns={columns}
        getRowId={({ id }) => id}
        emptyText="Chưa có khoản nào"
        minWidth={640}
        onPageChange={setPage}
      />
      {isCreating && user && <AdjustmentFormModal branches={user.branches} onClose={() => setIsCreating(false)} />}
    </Stack>
  );
}
