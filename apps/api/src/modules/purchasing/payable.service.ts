import {
  type PayableSummary,
  type SupplierInvoice,
  addDays,
  formatCurrency,
  getStoreDate,
  type invoiceQuerySchema,
  type supplierPaymentSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { forbidden, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, getBranchFilter } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { referenceSelect } from '../inventory/inventory.mapper';

const DUE_SOON_DAYS = 7;

const invoiceInclude = {
  supplier: referenceSelect,
  receipt: { select: { code: true } },
  payments: { include: { createdBy: { select: { fullName: true } } }, orderBy: { id: 'asc' } },
} satisfies Prisma.SupplierInvoiceInclude;

const toInvoice = (invoice: Prisma.SupplierInvoiceGetPayload<{ include: typeof invoiceInclude }>): SupplierInvoice => ({
  id: invoice.id,
  supplier: invoice.supplier,
  receiptCode: invoice.receipt.code,
  invoiceNo: invoice.invoiceNo,
  amount: invoice.amount,
  paidAmount: invoice.paidAmount,
  issuedOn: invoice.issuedOn,
  dueOn: invoice.dueOn,
  isOverdue: invoice.paidAmount < invoice.amount && invoice.dueOn < getStoreDate(),
  payments: invoice.payments.map(({ id, amount, method, paidOn, note, createdBy }) => ({
    id,
    amount,
    method,
    paidOn,
    note,
    createdBy: createdBy.fullName,
  })),
});

const unpaid = { paidAmount: { lt: prisma.supplierInvoice.fields.amount } };

export async function listInvoices(auth: AuthContext, query: z.output<typeof invoiceQuerySchema>) {
  const where: Prisma.SupplierInvoiceWhereInput = {
    branchId: getBranchFilter(auth),
    supplierId: query.supplierId,
    ...(query.isUnpaid && unpaid),
  };
  const [invoices, total] = await Promise.all([
    prisma.supplierInvoice.findMany({
      where,
      include: invoiceInclude,
      orderBy: [{ dueOn: query.isUnpaid ? 'asc' : 'desc' }, { id: 'desc' }],
      ...toPageArgs(query),
    }),
    prisma.supplierInvoice.count({ where }),
  ]);
  return toPaginated(invoices.map(toInvoice), total, query);
}

export async function getPayableSummary(auth: AuthContext): Promise<PayableSummary> {
  const today = getStoreDate();
  const sumWhere = async (dueOn?: Prisma.StringFilter) => {
    const { _sum } = await prisma.supplierInvoice.aggregate({
      where: { branchId: getBranchFilter(auth), ...unpaid, dueOn },
      _sum: { amount: true, paidAmount: true },
    });
    return (_sum.amount ?? 0) - (_sum.paidAmount ?? 0);
  };
  const [outstandingAmount, overdueAmount, dueSoonAmount] = await Promise.all([
    sumWhere(),
    sumWhere({ lt: today }),
    sumWhere({ gte: today, lte: addDays(today, DUE_SOON_DAYS) }),
  ]);
  return { outstandingAmount, overdueAmount, dueSoonAmount };
}

export async function payInvoice(auth: AuthContext, id: number, input: z.output<typeof supplierPaymentSchema>) {
  if (input.paidOn > getStoreDate()) throw invalidField('paidOn', 'Ngày trả không được ở tương lai');
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM supplier_invoices WHERE id = ${id} FOR UPDATE`;
    const invoice = await tx.supplierInvoice.findUnique({ where: { id } });
    if (!invoice) throw notFound('Không tìm thấy hóa đơn');
    if (!auth.hasAllBranches && !(invoice.branchId && auth.branchIds.includes(invoice.branchId))) throw forbidden();
    const remaining = invoice.amount - invoice.paidAmount;
    if (input.amount > remaining) throw invalidField('amount', `Chỉ còn nợ ${formatCurrency(remaining)}`);
    await tx.supplierPayment.create({ data: { ...input, invoiceId: id, createdById: auth.userId } });
    await tx.supplierInvoice.update({ where: { id }, data: { paidAmount: { increment: input.amount } } });
    await recordAudit(tx, auth, {
      action: 'supplier_invoice.pay',
      entity: 'supplier_invoice',
      entityId: id,
      after: { ...input, remaining: remaining - input.amount },
    });
  });
}
