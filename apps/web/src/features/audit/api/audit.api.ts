import type { AuditEntry, AuditQuery, Paginated } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const auditApi = { list: (query: AuditQuery) => http.get<Paginated<AuditEntry>>('/audit-logs', query) };
