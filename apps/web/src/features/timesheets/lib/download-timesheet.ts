import type { TimesheetEntry } from '@restaurant/shared';
import { type ExcelColumn, downloadExcel } from '@/lib/download-excel';

const MINUTES_PER_HOUR = 60;

const columns: ExcelColumn<TimesheetEntry>[] = [
  { header: 'Nhân viên', width: 28, getValue: ({ employee }) => employee.name },
  { header: 'Ca được xếp', getValue: ({ scheduledShifts }) => scheduledShifts },
  { header: 'Ca đủ công', getValue: ({ workedShifts }) => workedShifts },
  { header: 'Giờ công', getValue: ({ workedMinutes }) => Math.round((workedMinutes / MINUTES_PER_HOUR) * 100) / 100 },
  { header: 'Đi trễ', getValue: ({ lateCount }) => lateCount },
  { header: 'Về sớm', getValue: ({ earlyCount }) => earlyCount },
  { header: 'Thiếu công', getValue: ({ missingCount }) => missingCount },
  { header: 'Ngày nghỉ phép', getValue: ({ leaveDays }) => leaveDays },
];

export const downloadTimesheet = (month: string, rows: TimesheetEntry[]) =>
  downloadExcel({ fileName: `bang-cong-${month}`, sheet: `Bảng công ${month}`, columns, rows });
