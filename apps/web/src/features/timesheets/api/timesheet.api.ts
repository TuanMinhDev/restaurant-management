import type { MyTimesheet, Timesheet, TimesheetQuery, UnlockTimesheetInput } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const timesheetApi = {
  get: (query: TimesheetQuery) => http.get<Timesheet>('/timesheets', query),
  getMine: (month: string) => http.get<MyTimesheet>('/timesheets/mine', { month }),
  lock: (input: TimesheetQuery) => http.post('/timesheets/lock', input),
  unlock: (input: UnlockTimesheetInput) => http.post('/timesheets/unlock', input),
};
