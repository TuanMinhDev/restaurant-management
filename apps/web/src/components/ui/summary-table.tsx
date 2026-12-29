import { type Column, DataRows } from './data-table';

interface SummaryTableProps<Row extends object> {
  rows: Row[];
  columns: Column<Row>[];
  emptyText?: string;
  minWidth?: number;
}

export function SummaryTable<Row extends object>({
  rows,
  columns,
  emptyText = 'Chưa có số liệu',
  minWidth = 320,
}: SummaryTableProps<Row>) {
  return (
    <DataRows
      rows={rows.map((row, index) => ({ row, index }))}
      columns={columns.map((column) => ({ ...column, render: ({ row }: { row: Row }) => column.render(row) }))}
      getRowId={({ index }) => index}
      emptyText={emptyText}
      minWidth={minWidth}
    />
  );
}
