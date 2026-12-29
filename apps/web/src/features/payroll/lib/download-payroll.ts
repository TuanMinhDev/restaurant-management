import type { Payslip } from '@restaurant/shared';
import { type ExcelColumn, downloadExcel } from '@/lib/download-excel';

const MINUTES_PER_HOUR = 60;
const toHours = (minutes: number) => Math.round((minutes / MINUTES_PER_HOUR) * 100) / 100;

const columns: ExcelColumn<Payslip>[] = [
  { header: 'Nhân viên', width: 28, getValue: ({ employee }) => employee.name },
  { header: 'Ca đủ công', getValue: ({ workedShifts }) => workedShifts },
  { header: 'Giờ công', getValue: ({ workedMinutes }) => toHours(workedMinutes) },
  { header: 'Ngày phép có lương', getValue: ({ paidLeaveDays }) => paidLeaveDays },
  { header: 'Giờ làm thêm', getValue: ({ overtimeMinutes }) => toHours(overtimeMinutes) },
  { header: 'Lương chính', getValue: ({ basePay }) => basePay },
  { header: 'Lương làm thêm', getValue: ({ overtimePay }) => overtimePay },
  { header: 'Phụ cấp', getValue: ({ allowancePay }) => allowancePay },
  { header: 'Thưởng KPI', getValue: ({ kpiBonus }) => kpiBonus },
  { header: 'Khoản cộng', getValue: ({ additions }) => additions },
  { header: 'Khoản trừ', getValue: ({ deductions }) => deductions },
  { header: 'Thực nhận', getValue: ({ netPay }) => netPay },
];

export const downloadPayroll = (month: string, rows: Payslip[]) =>
  downloadExcel({ fileName: `bang-luong-${month}`, sheet: `Bảng lương ${month}`, columns, rows });
