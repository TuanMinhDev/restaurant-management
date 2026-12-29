import { formatCurrency } from '@restaurant/shared';
import { BarChart } from '@/components/ui/bar-chart';
import { formatShortDay } from '@/lib/format-date';

export const RevenueChart = ({ data }: { data: { date: string; revenue: number }[] }) => (
  <BarChart
    caption="Doanh thu theo ngày"
    data={data.map(({ date, revenue }) => ({ key: date, label: formatShortDay(date), value: revenue }))}
    formatValue={formatCurrency}
  />
);
