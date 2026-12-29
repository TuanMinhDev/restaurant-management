import { Alert, Grid, SimpleGrid, Text } from '@mantine/core';
import {
  EXPENSE_CATEGORY_LABELS,
  type FinanceReport,
  type ProfitFigures,
  formatCurrency,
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
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { type ExcelColumn, downloadExcel } from '@/lib/download-excel';
import { FilterBar } from '@/components/ui/filter-bar';
import { useFinanceReport } from '../hooks/use-reports';
import { describeChange, formatRate } from '../lib';

interface ProfitLine {
  label: string;
  key: keyof ProfitFigures;
  isCost?: boolean;
  isTotal?: boolean;
}

const PROFIT_LINES: ProfitLine[] = [
  { label: 'Doanh thu', key: 'revenue' },
  { label: 'Nguyên liệu đã dùng', key: 'ingredientCost', isCost: true },
  { label: 'Lãi gộp', key: 'grossProfit', isTotal: true },
  { label: 'Hỏng, hết hạn, lệch kiểm kê', key: 'stockLoss', isCost: true },
  { label: 'Lương', key: 'payroll', isCost: true },
  { label: 'Chi phí khác', key: 'expenses', isCost: true },
  { label: 'Lãi ròng', key: 'netProfit', isTotal: true },
];

const getAmount = (figures: ProfitFigures, { key, isCost }: ProfitLine) => (isCost ? -figures[key] : figures[key]);

function ProfitTable({ current, previous }: Pick<FinanceReport, 'current' | 'previous'>) {
  const columns: Column<ProfitLine>[] = [
    {
      header: 'Khoản',
      render: ({ label, isTotal }) => (
        <Text fz="sm" fw={isTotal ? 700 : 400}>
          {label}
        </Text>
      ),
    },
    {
      header: 'Tháng này',
      align: 'right',
      render: (line) => (
        <Text fz="sm" fw={line.isTotal ? 700 : 400}>
          {formatCurrency(getAmount(current, line))}
        </Text>
      ),
    },
    {
      header: 'Trên doanh thu',
      align: 'right',
      render: ({ key }) => (current.revenue ? formatRate(current[key] / current.revenue) : '-'),
    },
    { header: 'Tháng trước', align: 'right', render: (line) => formatCurrency(getAmount(previous, line)) },
  ];
  return <SummaryTable rows={PROFIT_LINES} columns={columns} minWidth={560} />;
}

const branchColumns: Column<FinanceReport['branches'][number]>[] = [
  { header: 'Chi nhánh', render: ({ branch }) => branch.name },
  { header: 'Doanh thu', align: 'right', render: ({ revenue }) => formatCurrency(revenue) },
  { header: 'Lãi gộp', align: 'right', render: ({ grossProfit }) => formatCurrency(grossProfit) },
  { header: 'Lương', align: 'right', render: ({ payroll }) => formatCurrency(payroll) },
  { header: 'Chi phí khác', align: 'right', render: ({ expenses }) => formatCurrency(expenses) },
  { header: 'Lãi ròng', align: 'right', render: ({ netProfit }) => formatCurrency(netProfit) },
];

function FinanceContent({ report }: { report: FinanceReport }) {
  const { current, previous, missingPayrolls, pendingExpenses } = report;
  return (
    <Grid gap="md">
      {(missingPayrolls.length > 0 || pendingExpenses > 0) && (
        <Grid.Col span={12}>
          <Alert color="turmeric" title="Số liệu tháng này chưa đủ">
            {missingPayrolls.length > 0 && <Text size="sm">Chưa duyệt bảng lương: {missingPayrolls.join(', ')}.</Text>}
            {pendingExpenses > 0 && (
              <Text size="sm">Còn {formatCurrency(pendingExpenses)} khoản chi chờ duyệt, chưa được tính.</Text>
            )}
          </Alert>
        </Grid.Col>
      )}
      <Grid.Col span={12}>
        <SimpleGrid cols={{ base: 1, xs: 3 }}>
          <StatCard
            label="Doanh thu"
            value={formatCurrency(current.revenue)}
            description={describeChange(current.revenue, previous.revenue)}
          />
          <StatCard
            label="Lãi gộp"
            value={formatCurrency(current.grossProfit)}
            description={describeChange(current.grossProfit, previous.grossProfit)}
          />
          <StatCard
            label="Lãi ròng"
            value={formatCurrency(current.netProfit)}
            description={current.revenue ? `${formatRate(current.netProfit / current.revenue)} doanh thu` : undefined}
          />
        </SimpleGrid>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 7 }}>
        <Section title="Lãi lỗ">
          <ProfitTable current={current} previous={previous} />
        </Section>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 5 }}>
        <Section title="Chi phí khác theo nhóm">
          <SummaryTable
            rows={report.expensesByCategory}
            emptyText="Chưa có khoản chi được duyệt"
            columns={[
              { header: 'Nhóm', render: ({ category }) => EXPENSE_CATEGORY_LABELS[category] },
              { header: 'Số tiền', align: 'right', render: ({ amount }) => formatCurrency(amount) },
            ]}
          />
        </Section>
      </Grid.Col>
      {report.branches.length > 1 && (
        <Grid.Col span={12}>
          <Section title="Theo chi nhánh">
            <SummaryTable rows={report.branches} columns={branchColumns} minWidth={760} />
          </Section>
        </Grid.Col>
      )}
    </Grid>
  );
}

const getExcelColumns = ({ current, previous }: FinanceReport): ExcelColumn<ProfitLine>[] => [
  { header: 'Khoản', width: 30, getValue: ({ label }) => label },
  { header: 'Tháng này', getValue: (line) => getAmount(current, line) },
  { header: 'Tháng trước', getValue: (line) => getAmount(previous, line) },
];

export function FinanceReportPanel() {
  const { selectedId } = useWorkBranch();
  const [month, setMonth] = useState(() => getStoreDate().slice(0, 7));
  const query = useFinanceReport({ month, branchId: selectedId ?? undefined });
  return (
    <>
      <FilterBar>
        <WorkBranchSelect allowAll />
        <MonthInput value={month} onChange={setMonth} />
        {query.data && (
          <ExportButton
            onExport={() =>
              downloadExcel({
                fileName: `lai-lo-${month}`,
                sheet: 'Lãi lỗ',
                columns: getExcelColumns(query.data),
                rows: PROFIT_LINES,
              })
            }
          />
        )}
      </FilterBar>
      <QueryState query={query}>{(report) => <FinanceContent report={report} />}</QueryState>
    </>
  );
}
