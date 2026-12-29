import type { AdjustmentQuery, PayrollQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { adjustmentKeys, myPayslipKeys, payrollKeys, salaryKeys } from '@/features/workforce/api/workforce.keys';
import { payrollApi } from '../api/payroll.api';

export const usePayrollPeriod = (query: PayrollQuery) =>
  useQuery({ queryKey: payrollKeys.list(query), queryFn: () => payrollApi.getPeriod(query) });

export const useSalaries = (branchId: number) =>
  useQuery({ queryKey: salaryKeys.list({ branchId }), queryFn: () => payrollApi.listSalaries(branchId) });

export const useMyPayslips = () => useQuery({ queryKey: myPayslipKeys.lists(), queryFn: payrollApi.listMyPayslips });

export const useAdjustments = (query: AdjustmentQuery) =>
  useQuery({
    queryKey: adjustmentKeys.list(query),
    queryFn: () => payrollApi.listAdjustments(query),
    placeholderData: keepPreviousData,
  });
