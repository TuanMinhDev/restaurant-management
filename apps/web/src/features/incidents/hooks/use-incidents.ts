import type { IncidentQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { incidentKeys } from '@/features/service/api/service.keys';
import { incidentApi } from '../api/incident.api';

export const useIncidents = (query: IncidentQuery) =>
  useQuery({
    queryKey: incidentKeys.list(query),
    queryFn: () => incidentApi.list(query),
    placeholderData: keepPreviousData,
  });
