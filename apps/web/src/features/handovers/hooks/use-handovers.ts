import type { HandoverQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { handoverKeys } from '@/features/workforce/api/workforce.keys';
import { handoverApi } from '../api/handover.api';

export const useHandovers = (query: HandoverQuery) =>
  useQuery({
    queryKey: handoverKeys.list(query),
    queryFn: () => handoverApi.list(query),
    placeholderData: keepPreviousData,
  });
