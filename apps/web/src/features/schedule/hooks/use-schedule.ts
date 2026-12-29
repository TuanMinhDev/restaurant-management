import type { ScheduleQuery } from '@restaurant/shared';
import { useQuery } from '@tanstack/react-query';
import { scheduleKeys, shiftTemplateKeys } from '@/features/workforce/api/workforce.keys';
import { scheduleApi } from '../api/schedule.api';

export const useScheduleBoard = (query: ScheduleQuery) =>
  useQuery({ queryKey: scheduleKeys.list(query), queryFn: () => scheduleApi.getBoard(query) });

export const useShiftTemplates = (branchId: number) =>
  useQuery({ queryKey: shiftTemplateKeys.list({ branchId }), queryFn: () => scheduleApi.listTemplates(branchId) });
