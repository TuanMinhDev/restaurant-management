import type { AttendanceQuery, AttendanceSummaryQuery, RequestQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  attendanceKeys,
  attendanceRequestKeys,
  attendanceSettingsKeys,
  attendanceSummaryKeys,
  todayShiftKeys,
} from '@/features/workforce/api/workforce.keys';
import { attendanceApi } from '../api/attendance.api';

const TODAY_REFRESH_MS = 60_000;

export const useAttendance = (query: AttendanceQuery) =>
  useQuery({
    queryKey: attendanceKeys.list(query),
    queryFn: () => attendanceApi.list(query),
    placeholderData: keepPreviousData,
    refetchInterval: TODAY_REFRESH_MS,
  });

export const useAttendanceSummary = (query: AttendanceSummaryQuery) =>
  useQuery({
    queryKey: attendanceSummaryKeys.list(query),
    queryFn: () => attendanceApi.getSummary(query),
    refetchInterval: TODAY_REFRESH_MS,
  });

export const useTodayShifts = () =>
  useQuery({ queryKey: todayShiftKeys.lists(), queryFn: attendanceApi.listToday, refetchInterval: TODAY_REFRESH_MS });

export const useAttendanceRequests = (query: RequestQuery) =>
  useQuery({
    queryKey: attendanceRequestKeys.list(query),
    queryFn: () => attendanceApi.listRequests(query),
    placeholderData: keepPreviousData,
  });

export const useAttendanceSettings = (branchId: number) =>
  useQuery({ queryKey: attendanceSettingsKeys.detail(branchId), queryFn: () => attendanceApi.getSettings(branchId) });
