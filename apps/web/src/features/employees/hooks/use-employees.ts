import type { EmployeeQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { assigneeKeys, coworkerKeys, employeeKeys, positionKeys } from '@/features/workforce/api/workforce.keys';
import { employeeApi } from '../api/employee.api';

export const useEmployees = (query: EmployeeQuery) =>
  useQuery({
    queryKey: employeeKeys.list(query),
    queryFn: () => employeeApi.list(query),
    placeholderData: keepPreviousData,
  });

export const usePositions = () => useQuery({ queryKey: positionKeys.lists(), queryFn: employeeApi.listPositions });

export const useCoworkers = (branchId: number) =>
  useQuery({ queryKey: coworkerKeys.list({ branchId }), queryFn: () => employeeApi.listCoworkers(branchId) });

export const useAssignees = (branchId: number) =>
  useQuery({ queryKey: assigneeKeys.list({ branchId }), queryFn: () => employeeApi.listAssignees(branchId) });
