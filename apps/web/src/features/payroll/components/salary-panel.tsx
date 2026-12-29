import { Badge, Paper } from '@mantine/core';
import { type EmployeeSalary, PAY_TYPE_UNITS, formatCurrency } from '@restaurant/shared';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { notifyError } from '@/lib/notify';
import { FilterBar } from '@/components/ui/filter-bar';
import { useSalaries } from '../hooks/use-payroll';
import { SalaryFormModal } from './salary-form-modal';

const formatMonth = (month: string) => month.split('-').reverse().join('/');

const columns: Column<EmployeeSalary>[] = [
  {
    header: 'Nhân viên',
    render: ({ employee, positions }) => <TwoLineText title={employee.name} description={positions.join(', ')} />,
  },
  {
    header: 'Mức lương',
    render: ({ profiles: [current] }) =>
      current ? (
        <TwoLineText
          title={`${formatCurrency(current.baseRate)} mỗi ${PAY_TYPE_UNITS[current.payType]}`}
          description={`Làm thêm ${current.overtimePercent}%`}
        />
      ) : (
        <Badge color="red">Chưa khai báo</Badge>
      ),
  },
  {
    header: 'Phụ cấp',
    render: ({ profiles: [current] }) =>
      current?.allowances.map(({ name, amount }) => `${name} ${formatCurrency(amount)}`).join(', ') || '-',
  },
  {
    header: 'Áp dụng từ',
    render: ({ profiles: [current, previous] }) =>
      current ? (
        <TwoLineText
          title={formatMonth(current.effectiveFrom)}
          description={
            previous && `Trước đó ${formatCurrency(previous.baseRate)} mỗi ${PAY_TYPE_UNITS[previous.payType]}`
          }
        />
      ) : (
        '-'
      ),
  },
  { header: 'Chi nhánh trả lương', render: ({ profiles: [current] }) => current?.branch.name ?? '-' },
];

export function SalaryPanel({ branchId }: { branchId: number }) {
  const query = useSalaries(branchId);
  const [selected, setSelected] = useState<EmployeeSalary | null>(null);
  const select = (salary: EmployeeSalary) =>
    salary.canEdit ? setSelected(salary) : notifyError(new Error('Bạn không thể tự sửa lương của mình'));
  return (
    <>
      <FilterBar>
        <WorkBranchSelect />
      </FilterBar>
      <Paper>
        <QueryState query={query}>
          {(salaries) => (
            <DataRows
              rows={salaries}
              columns={columns}
              getRowId={({ employee }) => employee.id}
              emptyText="Chi nhánh chưa có nhân viên"
              minWidth={880}
              onRowClick={select}
            />
          )}
        </QueryState>
      </Paper>
      {selected && <SalaryFormModal salary={selected} branchId={branchId} onClose={() => setSelected(null)} />}
    </>
  );
}
