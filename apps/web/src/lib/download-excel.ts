export interface ExcelColumn<Row> {
  header: string;
  getValue: (row: Row) => string | number | null;
  width?: number;
}

interface ExcelOptions<Row> {
  fileName: string;
  sheet: string;
  columns: ExcelColumn<Row>[];
  rows: Row[];
}

const DEFAULT_WIDTH = 16;

export async function downloadExcel<Row>({ fileName, sheet, columns, rows }: ExcelOptions<Row>) {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const header = columns.map((column) => ({ value: column.header, fontWeight: 'bold' as const }));
  const body = rows.map((row) => columns.map(({ getValue }) => ({ value: getValue(row) ?? '' })));
  await writeExcelFile([header, ...body], {
    sheet,
    columns: columns.map(({ width }) => ({ width: width ?? DEFAULT_WIDTH })),
    stickyRowsCount: 1,
  }).toFile(`${fileName}.xlsx`);
}
