import type { AuditQuery } from '@restaurant/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { auditApi } from '../api/audit.api';
import { auditKeys } from '../api/audit.keys';

export const useAuditLogs = (query: AuditQuery) =>
  useQuery({
    queryKey: auditKeys.list(query),
    queryFn: () => auditApi.list(query),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
