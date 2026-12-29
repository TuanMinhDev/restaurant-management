import type { RequestQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { leaveKeys } from '@/features/workforce/api/workforce.keys';
import { leaveApi } from '../api/leave.api';

export const useLeaveRequests = (query: RequestQuery) =>
  useQuery({ queryKey: leaveKeys.list(query), queryFn: () => leaveApi.list(query), placeholderData: keepPreviousData });
