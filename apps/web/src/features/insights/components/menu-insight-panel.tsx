import { Group, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import {
  MENU_CLASSES,
  MENU_CLASS_RULES,
  type MenuInsight,
  type MenuInsightItem,
  formatCurrency,
  formatPercent,
} from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { DateRangeInput } from '@/components/ui/date-range-input';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { SummaryTable } from '@/components/ui/summary-table';
import { useReportRange } from '@/features/reports/hooks/use-report-range';
import { FilterBar } from '@/components/ui/filter-bar';
import { useMenuInsight } from '../hooks/use-insights';
import { MenuClassBadge } from './insight-badges';

const DEFAULT_DAYS = 28;

const columns: Column<MenuInsightItem>[] = [
  { header: 'Món', render: ({ productName }) => productName },
  { header: 'Nhóm', render: ({ menuClass }) => <MenuClassBadge status={menuClass} /> },
  { header: 'Đã bán', align: 'right', render: ({ quantity }) => quantity },
  { header: 'Tiền món', align: 'right', render: ({ revenue }) => formatCurrency(revenue) },
  { header: 'Lãi mỗi phần', align: 'right', render: ({ unitMargin }) => formatCurrency(unitMargin) },
  {
    header: 'Tỷ lệ lãi',
    align: 'right',
    render: ({ marginRate, hasCost }) => (hasCost ? formatPercent(marginRate * 100) : 'Chưa có giá vốn'),
  },
];

function MenuInsightContent({ insight }: { insight: MenuInsight }) {
  return (
    <Stack>
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        {MENU_CLASSES.map((menuClass) => {
          const { description, advice } = MENU_CLASS_RULES[menuClass];
          const names = insight.items.filter((item) => item.menuClass === menuClass).map((item) => item.productName);
          return (
            <Paper key={menuClass} p="md">
              <Group justify="space-between" mb="xs">
                <MenuClassBadge status={menuClass} />
                <Text size="sm" c="dimmed">
                  {description}
                </Text>
              </Group>
              <Text size="sm" fw={600}>
                {names.join(', ') || 'Không có món'}
              </Text>
              <Text size="sm" mt={4}>
                {advice}
              </Text>
            </Paper>
          );
        })}
      </SimpleGrid>
      <Text size="sm" c="dimmed">
        Bán chạy là từ {String(insight.popularityThreshold).replace('.', ',')} phần trở lên, lãi cao là từ{' '}
        {formatCurrency(insight.marginThreshold)} mỗi phần trở lên.
      </Text>
      <Section title="Từng món">
        <SummaryTable rows={insight.items} columns={columns} emptyText="Chưa bán món nào" minWidth={720} />
      </Section>
    </Stack>
  );
}

export function MenuInsightPanel({ branchId }: { branchId: number }) {
  const { range, setRange } = useReportRange(DEFAULT_DAYS);
  const query = useMenuInsight({ ...range, branchId });
  return (
    <>
      <FilterBar>
        <DateRangeInput {...range} onChange={setRange} />
      </FilterBar>
      <QueryState query={query}>{(insight) => <MenuInsightContent insight={insight} />}</QueryState>
    </>
  );
}
