import { KPI_METRIC_INFO, type KpiCriterion, type KpiMetric, formatCurrency, formatQuantity } from '@restaurant/shared';

export const formatMetric = (metric: KpiMetric, value: number | null) => {
  if (value === null) return 'Chưa có số liệu';
  return metric === 'BRANCH_REVENUE' ? formatCurrency(value) : formatQuantity(value, KPI_METRIC_INFO[metric].unit);
};

export const describeTarget = ({ metric, target }: Pick<KpiCriterion, 'metric' | 'target'>) =>
  `${KPI_METRIC_INFO[metric].isLowerBetter ? 'Tối đa' : 'Mục tiêu'} ${formatMetric(metric, target)}`;
