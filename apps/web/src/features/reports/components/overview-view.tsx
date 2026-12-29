'use client';

import { Box, Grid, Group, SimpleGrid } from '@mantine/core';
import { ORDER_STATUSES, ORDER_STATUS_LABELS, type Overview, formatCurrency } from '@restaurant/shared';
import { IconCash, IconChartBar, IconReceipt, IconReceiptRefund } from '@tabler/icons-react';
import { PageHeader } from '@/components/layout/page-header';
import type { Column } from '@/components/ui/data-table';
import { DateRangeInput } from '@/components/ui/date-range-input';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { StatCard } from '@/components/ui/stat-card';
import { SummaryTable } from '@/components/ui/summary-table';
import { ProductImage } from '@/features/menu/components/product-image';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useReportRange } from '../hooks/use-report-range';
import { useOverview } from '../hooks/use-reports';
import { RevenueChart } from './revenue-chart';

const productColumns: Column<Overview['topProducts'][number]>[] = [
  {
    header: 'Món',
    render: ({ productName, imageUrl }) => (
      <Group gap="sm" wrap="nowrap">
        <Box w={40} h={40} style={{ flexShrink: 0, overflow: 'hidden', borderRadius: 10 }}>
          <ProductImage name={productName} imageUrl={imageUrl} />
        </Box>
        {productName}
      </Group>
    ),
  },
  { header: 'Đã bán', align: 'right', render: ({ quantity }) => quantity },
  { header: 'Doanh thu', align: 'right', render: ({ revenue }) => formatCurrency(revenue) },
];

const branchColumns: Column<Overview['branchRevenue'][number]>[] = [
  { header: 'Chi nhánh', render: ({ branchName }) => branchName },
  { header: 'Số đơn', align: 'right', render: ({ orders }) => orders },
  { header: 'Doanh thu', align: 'right', render: ({ revenue }) => formatCurrency(revenue) },
];

const statusColumns: Column<Overview['statusCounts'][number]>[] = [
  { header: 'Trạng thái', render: ({ status }) => ORDER_STATUS_LABELS[status] },
  { header: 'Số đơn', align: 'right', render: ({ count }) => count },
];

function OverviewContent({ overview }: { overview: Overview }) {
  const statuses = ORDER_STATUSES.flatMap((status) => overview.statusCounts.filter((row) => row.status === status));
  return (
    <Grid gap="md">
      <Grid.Col span={12}>
        <SimpleGrid cols={{ base: 2, lg: 4 }}>
          <StatCard
            icon={<IconCash size={20} />}
            color="brand"
            label="Doanh thu"
            value={formatCurrency(overview.revenue)}
          />
          <StatCard
            icon={<IconReceipt size={20} />}
            color="blue"
            label="Đơn hoàn thành"
            value={String(overview.completedOrders)}
          />
          <StatCard
            icon={<IconChartBar size={20} />}
            color="turmeric"
            label="Trung bình mỗi đơn"
            value={formatCurrency(overview.averageOrderValue)}
          />
          <StatCard
            icon={<IconReceiptRefund size={20} />}
            color="guava"
            label="Đơn hủy, tiền đã hoàn"
            value={`${overview.cancelledOrders} đơn, ${formatCurrency(overview.refundedAmount)}`}
          />
        </SimpleGrid>
      </Grid.Col>
      <Grid.Col span={12}>
        <Section title="Doanh thu theo ngày">
          <RevenueChart data={overview.dailyRevenue} />
        </Section>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 6 }}>
        <Section title="Món bán chạy">
          <SummaryTable rows={overview.topProducts} columns={productColumns} emptyText="Chưa có món nào được bán" />
        </Section>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 6 }}>
        <Section title="Đơn tạo trong kỳ">
          <SummaryTable rows={statuses} columns={statusColumns} emptyText="Chưa có đơn" />
        </Section>
      </Grid.Col>
      {overview.branchRevenue.length > 1 && (
        <Grid.Col span={12}>
          <Section title="Theo chi nhánh">
            <SummaryTable rows={overview.branchRevenue} columns={branchColumns} emptyText="Chưa có doanh thu" />
          </Section>
        </Grid.Col>
      )}
    </Grid>
  );
}

export function OverviewView() {
  const { selectedId } = useWorkBranch();
  const { range, setRange } = useReportRange();
  const query = useOverview({ ...range, branchId: selectedId ?? undefined });

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description="Doanh thu chỉ tính đơn đã hoàn thành và chưa hoàn tiền."
        actions={
          <>
            <WorkBranchSelect allowAll />
            <DateRangeInput {...range} onChange={setRange} />
          </>
        }
      />
      <QueryState query={query}>{(overview) => <OverviewContent overview={overview} />}</QueryState>
    </>
  );
}
