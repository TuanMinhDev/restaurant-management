import { Grid, SimpleGrid } from '@mantine/core';
import {
  DELIVERY_PARTNER_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  type ProductSales,
  type SalesReport,
  formatCurrency,
} from '@restaurant/shared';
import {
  IconCash,
  IconChartBar,
  IconCircleX,
  IconDiscount2,
  IconMotorbike,
  IconReceipt,
  IconReceiptRefund,
} from '@tabler/icons-react';
import { BarChart } from '@/components/ui/bar-chart';
import type { Column } from '@/components/ui/data-table';
import { DateRangeInput } from '@/components/ui/date-range-input';
import { ExportButton } from '@/components/ui/export-button';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { StatCard } from '@/components/ui/stat-card';
import { SummaryTable } from '@/components/ui/summary-table';
import { TwoLineText } from '@/components/ui/two-line-text';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { type ExcelColumn, downloadExcel } from '@/lib/download-excel';
import { FilterBar } from '@/components/ui/filter-bar';
import { useReportRange } from '../hooks/use-report-range';
import { useSalesReport } from '../hooks/use-reports';
import { describeChange, formatRate, salesColumns } from '../lib';
import { RevenueChart } from './revenue-chart';

const getMarginRate = ({ revenue, cost }: ProductSales) => (revenue && cost ? (revenue - cost) / revenue : null);

const productColumns: Column<ProductSales>[] = [
  {
    header: 'Món',
    render: ({ productName, categoryName }) => <TwoLineText title={productName} description={categoryName} />,
  },
  { header: 'Đã bán', align: 'right', render: ({ quantity }) => quantity },
  { header: 'Tiền món', align: 'right', render: ({ revenue }) => formatCurrency(revenue) },
  {
    header: 'Giá vốn',
    align: 'right',
    render: ({ cost }) => (cost ? formatCurrency(cost) : 'Chưa có công thức'),
  },
  {
    header: 'Tỷ lệ lãi gộp',
    align: 'right',
    render: (row) => (row.cost ? formatRate(getMarginRate(row)) : '-'),
  },
];

const productExcelColumns: ExcelColumn<ProductSales>[] = [
  { header: 'Món', width: 30, getValue: ({ productName }) => productName },
  { header: 'Danh mục', getValue: ({ categoryName }) => categoryName },
  { header: 'Số lượng', getValue: ({ quantity }) => quantity },
  { header: 'Tiền món', getValue: ({ revenue }) => revenue },
  { header: 'Giá vốn', getValue: ({ cost }) => cost },
];

const dayExcelColumns: ExcelColumn<SalesReport['daily'][number]>[] = [
  { header: 'Ngày', getValue: ({ date }) => date },
  { header: 'Số đơn', getValue: ({ orders }) => orders },
  { header: 'Doanh thu', getValue: ({ revenue }) => revenue },
];

function SalesContent({ report }: { report: SalesReport }) {
  const { summary, previous } = report;
  return (
    <Grid gap="md">
      <Grid.Col span={12}>
        <SimpleGrid cols={{ base: 2, lg: 4 }}>
          <StatCard
            icon={<IconCash size={20} />}
            color="brand"
            label="Doanh thu"
            value={formatCurrency(summary.revenue)}
            description={describeChange(summary.revenue, previous.revenue)}
          />
          <StatCard
            icon={<IconReceipt size={20} />}
            color="blue"
            label="Đơn hoàn thành"
            value={String(summary.orders)}
            description={describeChange(summary.orders, previous.orders)}
          />
          <StatCard
            icon={<IconChartBar size={20} />}
            color="turmeric"
            label="Trung bình mỗi đơn"
            value={formatCurrency(summary.averageOrderValue)}
          />
          <StatCard
            icon={<IconDiscount2 size={20} />}
            color="grape"
            label="Giảm giá"
            value={formatCurrency(summary.discounts)}
            description={`Trên ${formatCurrency(summary.subtotal)} tiền món`}
          />
          <StatCard
            icon={<IconMotorbike size={20} />}
            color="cyan"
            label="Phí giao hàng"
            value={formatCurrency(summary.deliveryFees)}
          />
          <StatCard
            icon={<IconCircleX size={20} />}
            color="guava"
            label="Đơn hủy"
            value={String(summary.cancelledOrders)}
            description={`${formatRate(summary.cancelRate)} số đơn đã tạo`}
          />
          <StatCard
            icon={<IconReceiptRefund size={20} />}
            color="orange"
            label="Hoàn tiền"
            value={formatCurrency(summary.refundedAmount)}
            description={`${summary.refunds} lần`}
          />
        </SimpleGrid>
      </Grid.Col>
      <Grid.Col span={12}>
        <Section title="Doanh thu theo ngày">
          <RevenueChart data={report.daily} />
        </Section>
      </Grid.Col>
      <Grid.Col span={12}>
        <Section title="Số đơn theo giờ đặt">
          <BarChart
            caption="Số đơn theo giờ đặt"
            data={report.hourly.map(({ hour, orders }) => ({ key: String(hour), label: `${hour}h`, value: orders }))}
            formatValue={(value) => `${value} đơn`}
          />
        </Section>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 6 }}>
        <Section title="Theo hình thức">
          <SummaryTable
            rows={report.byType}
            columns={[{ header: 'Hình thức', render: ({ type }) => ORDER_TYPE_LABELS[type] }, ...salesColumns]}
          />
        </Section>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 6 }}>
        <Section title="Đơn giao theo Grab, Xanh SM">
          <SummaryTable
            rows={report.byPartner}
            emptyText="Chưa có đơn giao"
            columns={[
              {
                header: 'Bên giao',
                render: ({ partner }) => (partner ? DELIVERY_PARTNER_LABELS[partner] : 'Chưa chọn'),
              },
              ...salesColumns,
            ]}
          />
        </Section>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 6 }}>
        <Section title="Theo cách trả tiền">
          <SummaryTable
            rows={report.byMethod}
            columns={[{ header: 'Cách trả', render: ({ method }) => PAYMENT_METHOD_LABELS[method] }, ...salesColumns]}
          />
        </Section>
      </Grid.Col>
      {report.byBranch.length > 1 && (
        <Grid.Col span={{ base: 12, lg: 6 }}>
          <Section title="Theo chi nhánh">
            <SummaryTable
              rows={report.byBranch}
              columns={[{ header: 'Chi nhánh', render: ({ branchName }) => branchName }, ...salesColumns]}
            />
          </Section>
        </Grid.Col>
      )}
      <Grid.Col span={{ base: 12, lg: 6 }}>
        <Section title="Theo nhân viên tạo đơn">
          <SummaryTable
            rows={report.byStaff}
            emptyText="Không có đơn do nhân viên tạo"
            columns={[{ header: 'Nhân viên', render: ({ staffName }) => staffName }, ...salesColumns]}
          />
        </Section>
      </Grid.Col>
      <Grid.Col span={12}>
        <Section
          title="Theo món"
          actions={
            <ExportButton
              onExport={() =>
                downloadExcel({
                  fileName: 'ban-hang-theo-mon',
                  sheet: 'Theo món',
                  columns: productExcelColumns,
                  rows: report.products,
                })
              }
            />
          }
        >
          <SummaryTable rows={report.products} columns={productColumns} minWidth={680} />
        </Section>
      </Grid.Col>
    </Grid>
  );
}

export function SalesReportPanel() {
  const { selectedId } = useWorkBranch();
  const { range, setRange } = useReportRange();
  const query = useSalesReport({ ...range, branchId: selectedId ?? undefined });
  return (
    <>
      <FilterBar>
        <WorkBranchSelect allowAll />
        <DateRangeInput {...range} onChange={setRange} />
        {query.data && (
          <ExportButton
            label="Tải Excel theo ngày"
            onExport={() =>
              downloadExcel({
                fileName: `doanh-thu-${range.from}-${range.to}`,
                sheet: 'Theo ngày',
                columns: dayExcelColumns,
                rows: query.data.daily,
              })
            }
          />
        )}
      </FilterBar>
      <QueryState query={query}>{(report) => <SalesContent report={report} />}</QueryState>
    </>
  );
}
