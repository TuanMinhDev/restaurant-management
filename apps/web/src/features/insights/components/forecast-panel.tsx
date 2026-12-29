import { Alert, Stack, Text } from '@mantine/core';
import {
  type DemandForecast,
  FORECAST_WEEKS,
  type IngredientForecast,
  type ProductForecast,
  formatPercent,
  formatQuantity,
} from '@restaurant/shared';
import type { Column } from '@/components/ui/data-table';
import { ExportButton } from '@/components/ui/export-button';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { SummaryTable } from '@/components/ui/summary-table';
import { type ExcelColumn, downloadExcel } from '@/lib/download-excel';
import { formatWeekday } from '@/lib/format-date';
import { useForecast } from '../hooks/use-insights';

const getProductColumns = (dates: string[]): Column<ProductForecast>[] => [
  { header: 'Món', render: ({ productName }) => productName },
  ...dates.map((date, index): Column<ProductForecast> => ({
    header: formatWeekday(date),
    align: 'right',
    render: ({ quantities }) => quantities[index],
  })),
  {
    header: 'Cả tuần',
    align: 'right',
    render: ({ total }) => (
      <Text fz="sm" fw={700}>
        {total}
      </Text>
    ),
  },
];

const ingredientColumns: Column<IngredientForecast>[] = [
  { header: 'Nguyên liệu', render: ({ itemName }) => itemName },
  { header: 'Sẽ cần', align: 'right', render: ({ needed, unit }) => formatQuantity(needed, unit) },
  { header: 'Đang có', align: 'right', render: ({ onHand, unit }) => formatQuantity(onHand, unit) },
  {
    header: 'Cần nhập thêm',
    align: 'right',
    render: ({ shortage, unit }) =>
      shortage > 0 ? (
        <Text fz="sm" fw={700} c="red">
          {formatQuantity(shortage, unit)}
        </Text>
      ) : (
        'Đủ dùng'
      ),
  },
  { header: 'Hết hàng vào', render: ({ runsOutOn }) => (runsOutOn ? formatWeekday(runsOutOn) : '-') },
];

const ingredientExcelColumns: ExcelColumn<IngredientForecast>[] = [
  { header: 'Nguyên liệu', width: 28, getValue: ({ itemName }) => itemName },
  { header: 'Đơn vị', getValue: ({ unit }) => unit },
  { header: 'Sẽ cần', getValue: ({ needed }) => needed },
  { header: 'Đang có', getValue: ({ onHand }) => onHand },
  { header: 'Cần nhập thêm', getValue: ({ shortage }) => shortage },
  { header: 'Hết hàng vào', getValue: ({ runsOutOn }) => runsOutOn },
];

function ForecastContent({ forecast }: { forecast: DemandForecast }) {
  const { weeksOfData, accuracy, dates, products, ingredients } = forecast;
  return (
    <Stack>
      {weeksOfData < FORECAST_WEEKS && (
        <Alert color="turmeric">
          Mới có {weeksOfData} tuần dữ liệu bán hàng. Từ {FORECAST_WEEKS} tuần trở lên thì dự báo đáng tin hơn.
        </Alert>
      )}
      <Text size="sm" c="dimmed">
        Tính từ số bán của cùng thứ trong {FORECAST_WEEKS} tuần gần nhất, tuần gần hơn được tính nặng hơn.
        {accuracy !== null && ` Thử lại với 7 ngày vừa rồi, dự báo đúng ${formatPercent(Math.round(accuracy * 100))}.`}
      </Text>
      <Section
        title="Nguyên liệu cho 7 ngày tới"
        actions={
          <ExportButton
            onExport={() =>
              downloadExcel({
                fileName: `du-bao-nguyen-lieu-${dates[0]}`,
                sheet: 'Nguyên liệu',
                columns: ingredientExcelColumns,
                rows: ingredients,
              })
            }
          />
        }
      >
        <SummaryTable
          rows={ingredients}
          columns={ingredientColumns}
          emptyText="Chưa có món nào có công thức"
          minWidth={640}
        />
      </Section>
      <Section title="Số món dự kiến bán">
        <SummaryTable
          rows={products}
          columns={getProductColumns(dates)}
          emptyText="Chưa có dữ liệu bán hàng"
          minWidth={900}
        />
      </Section>
    </Stack>
  );
}

export function ForecastPanel({ branchId }: { branchId: number }) {
  const query = useForecast(branchId);
  return <QueryState query={query}>{(forecast) => <ForecastContent forecast={forecast} />}</QueryState>;
}
