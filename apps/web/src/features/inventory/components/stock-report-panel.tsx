import { Button, Paper, SimpleGrid, Stack, Title } from '@mantine/core';
import {
  type StockReport,
  type StockReportRow,
  formatCurrency,
  formatPercent,
  formatQuantity,
  getMonthRange,
  getStoreDate,
} from '@restaurant/shared';
import { IconDownload } from '@tabler/icons-react';
import { useState } from 'react';
import { type Column, DataRows } from '@/components/ui/data-table';
import { DateRangeInput } from '@/components/ui/date-range-input';
import { QueryState } from '@/components/ui/query-state';
import { TwoLineText } from '@/components/ui/two-line-text';
import { StatCard } from '@/components/ui/stat-card';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { type ExcelColumn, downloadExcel } from '@/lib/download-excel';
import { formatDateTime } from '@/lib/format-date';
import { FilterBar } from '@/components/ui/filter-bar';
import { useStockReport } from '../hooks/use-inventory';

const NUMBER_FIELDS: { header: string; key: Exclude<keyof StockReportRow, 'item'> }[] = [
  { header: 'Đầu kỳ', key: 'openingQuantity' },
  { header: 'Nhập', key: 'receivedQuantity' },
  { header: 'Chế biến', key: 'soldQuantity' },
  { header: 'Hỏng, làm lại', key: 'wastedQuantity' },
  { header: 'Chuyển, nội bộ', key: 'otherQuantity' },
  { header: 'Kiểm kê', key: 'adjustedQuantity' },
  { header: 'Cuối kỳ', key: 'closingQuantity' },
];

const columns: Column<StockReportRow>[] = [
  { header: 'Mặt hàng', render: ({ item }) => <TwoLineText title={item.name} description={item.unit} /> },
  ...NUMBER_FIELDS.map(({ header, key }): Column<StockReportRow> => ({
    header,
    align: 'right',
    render: (row) => formatQuantity(row[key]),
  })),
  { header: 'Giá trị cuối', align: 'right', render: ({ closingValue }) => formatCurrency(closingValue) },
];

const excelColumns: ExcelColumn<StockReportRow>[] = [
  { header: 'Mã hàng', getValue: ({ item }) => item.code },
  { header: 'Tên hàng', width: 28, getValue: ({ item }) => item.name },
  { header: 'Đơn vị', width: 10, getValue: ({ item }) => item.unit },
  ...NUMBER_FIELDS.map(({ header, key }) => ({ header, getValue: (row: StockReportRow) => row[key] })),
  { header: 'Giá trị cuối kỳ', getValue: ({ closingValue }) => closingValue },
];

const overusedColumns: Column<StockReport['overused'][number]>[] = [
  { header: 'Mặt hàng', render: ({ item }) => item.name },
  {
    header: 'Theo công thức',
    align: 'right',
    render: ({ item, standardQuantity }) => formatQuantity(standardQuantity, item.unit),
  },
  {
    header: 'Dùng thêm',
    align: 'right',
    render: ({ item, excessQuantity }) => formatQuantity(excessQuantity, item.unit),
  },
  { header: 'Vượt', align: 'right', render: ({ excessPercent }) => formatPercent(excessPercent) },
];

const slowColumns: Column<StockReport['slowMoving'][number]>[] = [
  { header: 'Mặt hàng', render: ({ item }) => item.name },
  { header: 'Tồn', align: 'right', render: ({ item, quantity }) => formatQuantity(quantity, item.unit) },
  { header: 'Giá trị', align: 'right', render: ({ value }) => formatCurrency(value) },
  { header: 'Dùng lần cuối', render: ({ lastUsedAt }) => (lastUsedAt ? formatDateTime(lastUsedAt) : 'Chưa dùng') },
];

function ReportSections({ report }: { report: StockReport }) {
  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 2, md: 5 }}>
        <StatCard label="Nhập hàng" value={formatCurrency(report.receivedValue)} />
        <StatCard label="Dùng để bán" value={formatCurrency(report.soldValue)} />
        <StatCard label="Hỏng, làm lại" value={formatCurrency(report.wastedValue)} />
        <StatCard label="Lệch kiểm kê" value={formatCurrency(report.adjustedValue)} />
        <StatCard label="Tồn cuối kỳ" value={formatCurrency(report.closingValue)} />
      </SimpleGrid>
      <Paper>
        <DataRows
          rows={report.rows}
          columns={columns}
          getRowId={({ item }) => item.id}
          emptyText="Chưa có hàng trong kho"
          minWidth={980}
        />
      </Paper>
      <SimpleGrid cols={{ base: 1, lg: 2 }}>
        <Stack gap="sm">
          <Title order={2} fz={17}>
            Tiêu hao vượt công thức
          </Title>
          <Paper>
            <DataRows
              rows={report.overused}
              columns={overusedColumns}
              getRowId={({ item }) => item.id}
              emptyText="Không có mặt hàng vượt định lượng"
              minWidth={440}
            />
          </Paper>
        </Stack>
        <Stack gap="sm">
          <Title order={2} fz={17}>
            Hàng chậm luân chuyển
          </Title>
          <Paper>
            <DataRows
              rows={report.slowMoving}
              columns={slowColumns}
              getRowId={({ item }) => item.id}
              emptyText="Không có hàng nằm kho quá 30 ngày"
              minWidth={440}
            />
          </Paper>
        </Stack>
      </SimpleGrid>
    </Stack>
  );
}

export function StockReportPanel({ warehouseId }: { warehouseId: number }) {
  const today = getStoreDate();
  const [range, setRange] = useState({ from: getMonthRange(today.slice(0, 7)).from, to: today });
  const query = useStockReport({ warehouseId, ...range });
  const download = useApiMutation({
    mutationFn: (rows: StockReportRow[]) =>
      downloadExcel({
        fileName: `nhap-xuat-ton-${range.from}-${range.to}`,
        sheet: 'Nhập xuất tồn',
        columns: excelColumns,
        rows,
      }),
  });
  return (
    <>
      <FilterBar>
        <DateRangeInput {...range} onChange={setRange} />
        <Button
          ml="auto"
          variant="default"
          leftSection={<IconDownload size={16} />}
          disabled={!query.data?.rows.length}
          loading={download.isPending}
          onClick={() => query.data && download.mutate(query.data.rows)}
        >
          Xuất Excel
        </Button>
      </FilterBar>
      <QueryState query={query}>{(report) => <ReportSections report={report} />}</QueryState>
    </>
  );
}
