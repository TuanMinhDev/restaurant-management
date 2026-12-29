import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { AuditLogView } from '@/features/audit/components/audit-log-view';

export const metadata: Metadata = { title: 'Nhật ký' };

export default function AuditLogsPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.AUDIT_VIEW]}>
      <AuditLogView />
    </AuthGuard>
  );
}
