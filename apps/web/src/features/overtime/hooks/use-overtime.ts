import type { RequestQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { overtimeKeys } from '@/features/workforce/api/workforce.keys';
import { overtimeApi } from '../api/overtime.api';

export const useOvertime = (query: RequestQuery) =>
  useQuery({
    queryKey: overtimeKeys.list(query),
    queryFn: () => overtimeApi.list(query),
    placeholderData: keepPreviousData,
  });
