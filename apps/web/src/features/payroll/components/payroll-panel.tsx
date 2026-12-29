import { Alert, Button, Group, Modal, Paper, SimpleGrid, Stack } from '@mantine/core';
import {
  type Payroll,
  type Payslip,
  addDays,
  formatCurrency,
  formatMinutes,
  getMonthRange,
  getStoreDate,
} from '@restaurant/shared';
import { IconFileSpreadsheet } from '@tabler/icons-react';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { MonthInput } from '@/components/ui/month-input';
import { QueryState } from '@/components/ui/query-state';
import { StatCard } from '@/components/ui/stat-card';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { formatDateTime } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { usePayrollPeriod } from '../hooks/use-payroll';
import { downloadPayroll } from '../lib/download-payroll';
import { PayrollActions } from './payroll-actions';
import { PayrollStatusBadge } from './payroll-status-badge';
import { PayslipContent } from './payslip-content';

const columns: Column<Payslip>[] = [
  { header: 'Nhân viên', render: ({ employee }) => employee.name },
  { header: 'Ca', align: 'right', render: ({ workedShifts }) => workedShifts },
  { header: 'Giờ công', align: 'right', render: ({ workedMinutes }) => formatMinutes(workedMinutes) },
  { header: 'Lương chính', align: 'right', render: ({ basePay }) => formatCurrency(basePay) },
  { header: 'Làm thêm', align: 'right', render: ({ overtimePay }) => formatCurrency(overtimePay) },
  {
    header: 'Phụ cấp, thưởng',
    align: 'right',
    render: ({ allowancePay, kpiBonus, additions }) => formatCurrency(allowancePay + kpiBonus + additions),
  },
  { header: 'Khoản trừ', align: 'right', render: ({ deductions }) => formatCurrency(deductions) },
  { header: 'Thực nhận', align: 'right', render: ({ netPay }) => <b>{formatCurrency(netPay)}</b> },
];

function PayrollTable({ payroll }: { payroll: Payroll }) {
  const [selected, setSelected] = useState<Payslip | null>(null);
  const unpaidAcknowledgements = payroll.payslips.filter(({ acknowledgedAt }) => !acknowledgedAt).length;
  return (
    <Stack>
      <SimpleGrid cols={{ base: 2, md: 4 }}>
        <StatCard label="Tổng thực nhận" value={formatCurrency(payroll.total)} />
        <StatCard label="Số nhân viên" value={String(payroll.payslips.length)} />
        <StatCard label="Tính lúc" value={formatDateTime(payroll.calculatedAt)} />
        <StatCard
          label={payroll.status === 'PAID' ? 'Chưa xác nhận nhận lương' : 'Người lập'}
          value={payroll.status === 'PAID' ? `${unpaidAcknowledgements} người` : payroll.createdBy.name}
        />
      </SimpleGrid>
      {payroll.note && <Alert color="turmeric">Ghi chú khi duyệt: {payroll.note}</Alert>}
      <Paper>
        <DataRows
          rows={payroll.payslips}
          columns={columns}
          getRowId={({ id }) => id}
          emptyText="Bảng lương chưa có nhân viên"
          minWidth={960}
          onRowClick={setSelected}
        />
      </Paper>
      {selected && (
        <Modal opened onClose={() => setSelected(null)} title={`Phiếu lương ${selected.employee.name}`} size="lg">
          <PayslipContent payslip={selected} />
        </Modal>
      )}
    </Stack>
  );
}

const getPreviousMonth = () => addDays(getMonthRange(getStoreDate().slice(0, 7)).from, -1).slice(0, 7);

export function PayrollPanel({ branchId }: { branchId: number }) {
  const [month, setMonth] = useState(getPreviousMonth);
  const query = usePayrollPeriod({ branchId, month });
  const exportFile = useApiMutation({ mutationFn: (rows: Payslip[]) => downloadPayroll(month, rows) });
  return (
    <>
      <FilterBar>
        <WorkBranchSelect />
        <MonthInput value={month} onChange={setMonth} />
        {query.data && (
          <Group gap="xs" ml={{ base: 0, sm: 'auto' }}>
            {query.data.payroll && (
              <>
                <PayrollStatusBadge status={query.data.payroll.status} />
                <Button
                  variant="default"
                  leftSection={<IconFileSpreadsheet size={16} />}
                  loading={exportFile.isPending}
                  onClick={() => exportFile.mutate(query.data.payroll?.payslips ?? [])}
                >
                  Xuất Excel
                </Button>
              </>
            )}
            <PayrollActions period={query.data} query={{ branchId, month }} />
          </Group>
        )}
      </FilterBar>
      <QueryState query={query}>
        {({ payroll, isTimesheetLocked, pendingAdjustments }) => (
          <Stack>
            {!isTimesheetLocked && (
              <Alert color="turmeric">
                Bảng công tháng này chưa chốt. Chốt ở mục Chấm công rồi mới tính lương được.
              </Alert>
            )}
            {pendingAdjustments > 0 && (
              <Alert color="turmeric">
                Còn {pendingAdjustments} khoản cộng trừ chưa duyệt, các khoản này chưa được tính vào lương.
              </Alert>
            )}
            {payroll ? (
              <PayrollTable payroll={payroll} />
            ) : (
              <Paper>
                <EmptyState title="Tháng này chưa có bảng lương" />
              </Paper>
            )}
          </Stack>
        )}
      </QueryState>
    </>
  );
}
