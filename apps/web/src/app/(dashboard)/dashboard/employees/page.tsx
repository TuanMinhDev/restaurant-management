import { PERMISSIONS } from '@restaurant/shared';
import type { Metadata } from 'next';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { EmployeeView } from '@/features/employees/components/employee-view';

export const metadata: Metadata = { title: 'Nhân viên' };

export default function EmployeesPage() {
  return (
    <AuthGuard permissions={[PERMISSIONS.EMPLOYEE_VIEW]}>
      <EmployeeView />
    </AuthGuard>
  );
}
