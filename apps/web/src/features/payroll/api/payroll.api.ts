import type {
  AdjustmentInput,
  AdjustmentQuery,
  EmployeeSalary,
  Paginated,
  PayrollAdjustment,
  PayrollPeriod,
  PayrollQuery,
  Payslip,
  ReviewInput,
  SalaryProfileInput,
} from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const payrollApi = {
  getPeriod: (query: PayrollQuery) => http.get<PayrollPeriod>('/payroll/period', query),
  calculate: (input: PayrollQuery) => http.post('/payroll/calculate', input),
  submit: (input: PayrollQuery) => http.post('/payroll/submit', input),
  review: (id: number, input: ReviewInput) => http.post(`/payroll/${id}/review`, input),
  pay: (id: number) => http.post(`/payroll/${id}/pay`),
  listSalaries: (branchId: number) => http.get<EmployeeSalary[]>('/payroll/salaries', { branchId }),
  saveSalary: (userId: number, input: SalaryProfileInput) => http.put(`/payroll/salaries/${userId}`, input),
  listAdjustments: (query: AdjustmentQuery) => http.get<Paginated<PayrollAdjustment>>('/payroll/adjustments', query),
  createAdjustment: (input: AdjustmentInput) => http.post('/payroll/adjustments', input),
  cancelAdjustment: (id: number) => http.post(`/payroll/adjustments/${id}/cancel`),
  reviewAdjustment: (id: number, input: ReviewInput) => http.post(`/payroll/adjustments/${id}/review`, input),
  listMyPayslips: () => http.get<Payslip[]>('/payroll/payslips/mine'),
  acknowledgePayslip: (id: number) => http.post(`/payroll/payslips/${id}/acknowledge`),
};
