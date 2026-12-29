import { createQueryKeys } from '@/lib/create-query-keys';

export const employeeKeys = createQueryKeys('employees');
export const positionKeys = createQueryKeys('positions');
export const coworkerKeys = createQueryKeys('coworkers');
export const assigneeKeys = createQueryKeys('assignees');
export const shiftTemplateKeys = createQueryKeys('shift-templates');
export const scheduleKeys = createQueryKeys('schedules');
export const myWeekKeys = createQueryKeys('my-week');
export const swapKeys = createQueryKeys('shift-swaps');
export const swapCandidateKeys = createQueryKeys('swap-candidates');
export const leaveKeys = createQueryKeys('leave-requests');
export const attendanceKeys = createQueryKeys('attendance');
export const todayShiftKeys = createQueryKeys('today-shifts');
export const attendanceRequestKeys = createQueryKeys('attendance-requests');
export const attendanceSettingsKeys = createQueryKeys('attendance-settings');
export const timesheetKeys = createQueryKeys('timesheets');
export const myTimesheetKeys = createQueryKeys('my-timesheet');
export const attendanceSummaryKeys = createQueryKeys('attendance-summary');
export const announcementKeys = createQueryKeys('announcements');
export const checklistKeys = createQueryKeys('checklists');
export const checklistTemplateKeys = createQueryKeys('checklist-templates');
export const handoverKeys = createQueryKeys('handovers');
export const overtimeKeys = createQueryKeys('overtime');
export const kpiReviewKeys = createQueryKeys('kpi-reviews');
export const kpiTemplateKeys = createQueryKeys('kpi-templates');
export const myKpiKeys = createQueryKeys('my-kpi');
export const salaryKeys = createQueryKeys('salaries');
export const adjustmentKeys = createQueryKeys('payroll-adjustments');
export const payrollKeys = createQueryKeys('payroll');
export const myPayslipKeys = createQueryKeys('my-payslips');

export const WORKFORCE_KEYS = [
  employeeKeys,
  positionKeys,
  coworkerKeys,
  assigneeKeys,
  shiftTemplateKeys,
  scheduleKeys,
  myWeekKeys,
  swapKeys,
  swapCandidateKeys,
  leaveKeys,
  attendanceKeys,
  todayShiftKeys,
  attendanceRequestKeys,
  attendanceSettingsKeys,
  timesheetKeys,
  myTimesheetKeys,
  handoverKeys,
  attendanceSummaryKeys,
  announcementKeys,
  checklistKeys,
  checklistTemplateKeys,
  overtimeKeys,
  kpiReviewKeys,
  kpiTemplateKeys,
  myKpiKeys,
  salaryKeys,
  adjustmentKeys,
  payrollKeys,
  myPayslipKeys,
].map(({ all }) => all);
