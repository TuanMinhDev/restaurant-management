import type { TimesheetQuery } from '@restaurant/shared';
import { useQuery } from '@tanstack/react-query';
import { myTimesheetKeys, timesheetKeys } from '@/features/workforce/api/workforce.keys';
import { timesheetApi } from '../api/timesheet.api';

export const useTimesheet = (query: TimesheetQuery) =>
  useQuery({ queryKey: timesheetKeys.list(query), queryFn: () => timesheetApi.get(query) });

export const useMyTimesheet = (month: string) =>
  useQuery({ queryKey: myTimesheetKeys.list({ month }), queryFn: () => timesheetApi.getMine(month) });
