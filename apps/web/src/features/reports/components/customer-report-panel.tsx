import { Grid, SimpleGrid } from '@mantine/core';
import { COMPLAINT_KIND_LABELS, type CustomerReport, formatCurrency } from '@restaurant/shared';
import { DateRangeInput } from '@/components/ui/date-range-input';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { StatCard } from '@/components/ui/stat-card';
import { SummaryTable } from '@/components/ui/summary-table';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { TierBadge } from '@/features/customers/components/tier-badge';
import { FilterBar } from '@/components/ui/filter-bar';
import { useReportRange } from '../hooks/use-report-range';
import { useCustomerReport } from '../hooks/use-reports';
import { formatRate, salesColumns } from '../lib';

const DEFAULT_DAYS = 30;

function CustomerContent({ report }: { report: CustomerReport }) {
  const { reservations, buyingCustomers, returningCustomers } = report;
  return (
    <Grid gap="md">
      <Grid.Col span={12}>
        <SimpleGrid cols={{ base: 2, lg: 4 }}>
          <StatCard label="Khách mới đăng ký" value={String(report.newCustomers)} />
          <StatCard
            label="Khách thành viên đã mua"
            value={String(buyingCustomers)}
            description={`${report.guestOrders} đơn của khách không tài khoản`}
          />
          <StatCard
            label="Khách quay lại"
            value={String(returningCustomers)}
            description={
              buyingCustomers ? `${formatRate(returningCustomers / buyingCustomers)} khách đã mua` : undefined
            }
          />
          <StatCard
            label="Điểm đánh giá"
            value={report.averageRating === null ? 'Chưa có' : String(report.averageRating).replace('.', ',')}
            description={`${report.reviewCount} đánh giá`}
          />
          <StatCard
            label="Giảm bằng mã"
            value={formatCurrency(report.voucherDiscount)}
            description={`${report.voucherOrders} đơn dùng mã`}
          />
          <StatCard
            label="Điểm đã tích"
            value={String(report.pointsEarned)}
            description={`Đã dùng ${report.pointsUsed} điểm`}
          />
          <StatCard
            label="Lượt đặt bàn"
            value={String(reservations.total)}
            description={`${reservations.seated} đến, ${reservations.cancelled} hủy, ${reservations.noShow} không đến`}
          />
        </SimpleGrid>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 7 }}>
        <Section title="Khách mua nhiều nhất">
          <SummaryTable
            rows={report.topCustomers}
            emptyText="Chưa có khách thành viên mua hàng"
            minWidth={440}
            columns={[
              { header: 'Khách', render: ({ customer }) => customer.name },
              { header: 'Hạng', render: ({ tier }) => <TierBadge status={tier} /> },
              ...salesColumns,
            ]}
          />
        </Section>
      </Grid.Col>
      <Grid.Col span={{ base: 12, lg: 5 }}>
        <Section title="Khiếu nại">
          <SummaryTable
            rows={report.complaints}
            emptyText="Không có khiếu nại"
            columns={[
              { header: 'Về việc', render: ({ kind }) => COMPLAINT_KIND_LABELS[kind] },
              { header: 'Số lần', align: 'right', render: ({ count }) => count },
            ]}
          />
        </Section>
      </Grid.Col>
    </Grid>
  );
}

export function CustomerReportPanel() {
  const { selectedId } = useWorkBranch();
  const { range, setRange } = useReportRange(DEFAULT_DAYS);
  const query = useCustomerReport({ ...range, branchId: selectedId ?? undefined });
  return (
    <>
      <FilterBar>
        <WorkBranchSelect allowAll />
        <DateRangeInput {...range} onChange={setRange} />
      </FilterBar>
      <QueryState query={query}>{(report) => <CustomerContent report={report} />}</QueryState>
    </>
  );
}
