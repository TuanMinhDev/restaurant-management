import { SimpleGrid } from '@mantine/core';
import {
  type EmployeePerformance,
  type WorkforceReport,
  formatCurrency,
  formatMinutes,
  getStoreDate,
} from '@restaurant/shared';
import { useState } from 'react';
import type { Column } from '@/components/ui/data-table';
import { ExportButton } from '@/components/ui/export-button';
import { MonthInput } from '@/components/ui/month-input';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { StatCard } from '@/components/ui/stat-card';
import { SummaryTable } from '@/components/ui/summary-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { type ExcelColumn, downloadExcel } from '@/lib/download-excel';
import { FilterBar } from '@/components/ui/filter-bar';
import { useWorkforceReport } from '../hooks/use-reports';
import { formatRate } from '../lib';

const columns: Column<EmployeePerformance>[] = [
  {
    header: 'Nhân viên',
    render: ({ employee, branchName }) => <TwoLineText title={employee.name} description={branchName} />,
  },
  { header: 'Số ca', align: 'right', render: ({ shifts }) => shifts },
  { header: 'Giờ làm', align: 'right', render: ({ workedMinutes }) => formatMinutes(workedMinutes) },
  { header: 'Làm thêm', align: 'right', render: ({ overtimeMinutes }) => formatMinutes(overtimeMinutes) },
  { header: 'Đi trễ', align: 'right', render: ({ lateCount }) => lateCount },
  { header: 'Vắng', align: 'right', render: ({ missingCount }) => missingCount },
  { header: 'Đơn đã tạo', align: 'right', render: ({ orders }) => orders },
  { header: 'Doanh thu', align: 'right', render: ({ revenue }) => formatCurrency(revenue) },
];

const excelColumns: ExcelColumn<EmployeePerformance>[] = [
  { header: 'Nhân viên', width: 26, getValue: ({ employee }) => employee.name },
  { header: 'Chi nhánh', width: 22, getValue: ({ branchName }) => branchName },
  { header: 'Số ca', getValue: ({ shifts }) => shifts },
  { header: 'Phút làm', getValue: ({ workedMinutes }) => workedMinutes },
  { header: 'Phút làm thêm', getValue: ({ overtimeMinutes }) => overtimeMinutes },
  { header: 'Số lần trễ', getValue: ({ lateCount }) => lateCount },
  { header: 'Số ca vắng', getValue: ({ missingCount }) => missingCount },
  { header: 'Đơn đã tạo', getValue: ({ orders }) => orders },
  { header: 'Doanh thu', getValue: ({ revenue }) => revenue },
];

function WorkforceContent({ report, month }: { report: WorkforceReport; month: string }) {
  return (
    <>
      <SimpleGrid cols={{ base: 2, lg: 5 }} mb="md">
        <StatCard label="Tổng giờ làm" value={formatMinutes(report.workedMinutes)} />
        <StatCard label="Doanh thu mỗi giờ công" value={formatCurrency(report.revenuePerHour)} />
        <StatCard label="Đơn mỗi giờ công" value={String(report.ordersPerHour).replace('.', ',')} />
        <StatCard label="Tỷ lệ đi làm" value={formatRate(report.attendanceRate)} />
        <StatCard label="Tỷ lệ đúng giờ" value={formatRate(report.punctualRate)} />
      </SimpleGrid>
      <Section
        title="Từng nhân viên"
        actions={
          <ExportButton
            onExport={() =>
              downloadExcel({
                fileName: `nang-suat-${month}`,
                sheet: 'Nhân viên',
                columns: excelColumns,
                rows: report.employees,
              })
            }
          />
        }
      >
        <SummaryTable
          rows={report.employees}
          columns={columns}
          emptyText="Tháng này chưa có dữ liệu chấm công"
          minWidth={900}
        />
      </Section>
    </>
  );
}

export function WorkforceReportPanel() {
  const { selectedId } = useWorkBranch();
  const [month, setMonth] = useState(() => getStoreDate().slice(0, 7));
  const query = useWorkforceReport({ month, branchId: selectedId ?? undefined });
  return (
    <>
      <FilterBar>
        <WorkBranchSelect allowAll />
        <MonthInput value={month} onChange={setMonth} />
      </FilterBar>
      <QueryState query={query}>{(report) => <WorkforceContent report={report} month={month} />}</QueryState>
    </>
  );
}
