import { type TransferPayment, type bankTransferQuerySchema, endOfStoreDay, startOfStoreDay } from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import { conflict, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { toIso } from '../../lib/iso-date';
import { personSelect } from '../../lib/person';
import { recordAudit } from '../audit/audit.service';

export async function listTransfers(
  auth: AuthContext,
  { branchId, date }: z.output<typeof bankTransferQuerySchema>,
): Promise<TransferPayment[]> {
  assertBranchAccess(auth, branchId);
  const payments = await prisma.payment.findMany({
    where: {
      method: 'BANK_TRANSFER',
      createdAt: { gte: startOfStoreDay(date), lte: endOfStoreDay(date) },
      order: { branchId },
    },
    include: {
      order: { select: { code: true, customerName: true } },
      createdBy: personSelect,
      reconciledBy: personSelect,
    },
    orderBy: { id: 'asc' },
  });
  return payments.map((payment) => ({
    id: payment.id,
    orderId: payment.orderId,
    orderCode: payment.order.code,
    customerName: payment.order.customerName,
    kind: payment.kind,
    amount: payment.amount,
    reference: payment.reference,
    receivedBy: payment.createdBy.fullName,
    reconciledBy: payment.reconciledBy?.fullName ?? null,
    reconciledAt: toIso(payment.reconciledAt),
    createdAt: payment.createdAt.toISOString(),
  }));
}

export async function reconcileTransfer(auth: AuthContext, id: number, isReconciled: boolean) {
  const payment = await prisma.payment.findUnique({ where: { id }, include: { order: true } });
  if (payment?.method !== 'BANK_TRANSFER') throw notFound('Không tìm thấy giao dịch chuyển khoản');
  assertBranchAccess(auth, payment.order.branchId);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.payment.updateMany({
      where: { id, reconciledAt: isReconciled ? null : { not: null } },
      data: isReconciled
        ? { reconciledAt: new Date(), reconciledById: auth.userId }
        : { reconciledAt: null, reconciledById: null },
    });
    if (count === 0) throw conflict('Giao dịch vừa được người khác cập nhật');
    await recordAudit(tx, auth, {
      action: isReconciled ? 'payment.reconcile' : 'payment.unreconcile',
      entity: 'order',
      entityId: payment.orderId,
      after: { amount: payment.amount, reference: payment.reference },
    });
  });
}
