import { Button } from '@mantine/core';
import {
  PERMISSIONS,
  type PayrollPeriod,
  type PayrollQuery,
  type ReviewInput,
  formatCurrency,
} from '@restaurant/shared';
import { openConfirmModal } from '@/components/ui/confirm-modal';
import { ReviewActions } from '@/components/ui/review-actions';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { useCanReview } from '@/features/auth/hooks/use-can-review';
import { useWorkforceMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { payrollApi } from '../api/payroll.api';

export function PayrollActions({ period, query }: { period: PayrollPeriod; query: PayrollQuery }) {
  const { can } = usePermissions();
  const canReview = useCanReview(PERMISSIONS.PAYROLL_APPROVE);
  const calculate = useWorkforceMutation({
    mutationFn: () => payrollApi.calculate(query),
    successMessage: 'Đã tính lương',
  });
  const submit = useWorkforceMutation({
    mutationFn: () => payrollApi.submit(query),
    successMessage: 'Đã gửi duyệt bảng lương',
  });
  const review = useWorkforceMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: number }) => payrollApi.review(id, input),
    successMessage: 'Đã xử lý bảng lương',
  });
  const pay = useWorkforceMutation({ mutationFn: payrollApi.pay, successMessage: 'Đã ghi nhận trả lương' });
  const { payroll, isTimesheetLocked } = period;

  if (!payroll || payroll.status === 'DRAFT') {
    if (!can(PERMISSIONS.PAYROLL_MANAGE)) return null;
    return (
      <>
        <Button
          variant={payroll ? 'default' : 'filled'}
          disabled={!isTimesheetLocked}
          loading={calculate.isPending}
          onClick={() => calculate.mutate()}
        >
          {payroll ? 'Tính lại' : 'Tính lương'}
        </Button>
        {payroll && (
          <Button loading={submit.isPending} onClick={() => submit.mutate()}>
            Gửi duyệt
          </Button>
        )}
      </>
    );
  }
  if (payroll.status === 'PENDING') {
    return canReview(payroll.createdBy.id) ? (
      <ReviewActions
        rejectLabel="Trả lại"
        isSubmitting={review.isPending}
        onReview={(input) => review.mutate({ id: payroll.id, ...input })}
      />
    ) : null;
  }
  if (payroll.status === 'APPROVED' && can(PERMISSIONS.PAYROLL_APPROVE)) {
    return (
      <Button
        loading={pay.isPending}
        onClick={() =>
          openConfirmModal({
            title: 'Ghi nhận trả lương',
            message: `Xác nhận đã trả ${formatCurrency(payroll.total)} cho ${payroll.payslips.length} nhân viên?`,
            confirmLabel: 'Đã trả lương',
            onConfirm: () => pay.mutate(payroll.id),
          })
        }
      >
        Ghi nhận đã trả
      </Button>
    );
  }
  return null;
}
