import {
  type Complaint,
  type ComplaintStatus,
  PERMISSIONS,
  type complaintQuerySchema,
  type complaintResolveSchema,
  type customerComplaintSchema,
  type staffComplaintSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, getBranchFilter } from '../../lib/auth-context';
import { toIso } from '../../lib/iso-date';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect, toPerson } from '../../lib/person';
import { recordAudit } from '../audit/audit.service';
import { findBranchUserIds } from '../auth/auth.repository';
import { findCustomerByPhone } from '../customers/customer.lookup';
import { notify } from '../notifications/notification.service';
import { createPersonalVoucher } from '../promotions/personal-voucher';

const COMPLAINTS_LINK = '/dashboard/feedback?tab=complaints';
const COMPENSATION_DAYS = 30;
const OPEN_STATUSES: ComplaintStatus[] = ['OPEN', 'PROCESSING'];

export const complaintInclude = {
  branch: { select: { id: true, name: true } },
  order: { select: { code: true } },
  assignee: personSelect,
  createdBy: personSelect,
  voucher: { select: { code: true } },
} satisfies Prisma.ComplaintInclude;

export const toComplaint = (
  complaint: Prisma.ComplaintGetPayload<{ include: typeof complaintInclude }>,
): Complaint => ({
  id: complaint.id,
  branch: complaint.branch,
  orderId: complaint.orderId,
  orderCode: complaint.order?.code ?? null,
  customerId: complaint.customerId,
  customerName: complaint.customerName,
  customerPhone: complaint.customerPhone,
  kind: complaint.kind,
  description: complaint.description,
  status: complaint.status,
  assignee: complaint.assignee && toPerson(complaint.assignee),
  resolution: complaint.resolution,
  voucherCode: complaint.voucher?.code ?? null,
  createdBy: complaint.createdBy.fullName,
  createdAt: complaint.createdAt.toISOString(),
  resolvedAt: toIso(complaint.resolvedAt),
});

async function saveComplaint(auth: AuthContext, data: Omit<Prisma.ComplaintUncheckedCreateInput, 'createdById'>) {
  const { id } = await prisma.complaint.create({ data: { ...data, createdById: auth.userId } });
  const managers = await findBranchUserIds(prisma, data.branchId, PERMISSIONS.FEEDBACK_MANAGE);
  await notify({
    userIds: managers.filter((userId) => userId !== auth.userId),
    title: 'Có khiếu nại mới',
    body: `${data.customerName}: ${data.description}`.slice(0, 255),
    link: COMPLAINTS_LINK,
  });
  return { id };
}

export async function submitComplaint(auth: AuthContext, input: z.output<typeof customerComplaintSchema>) {
  const order = await prisma.order.findFirst({ where: { id: input.orderId, customerId: auth.userId } });
  if (!order) throw notFound('Không tìm thấy đơn hàng');
  const openCount = await prisma.complaint.count({ where: { orderId: order.id, status: { in: OPEN_STATUSES } } });
  if (openCount) throw conflict('Đơn này đang có khiếu nại chờ xử lý');
  return saveComplaint(auth, {
    ...input,
    branchId: order.branchId,
    customerId: auth.userId,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
  });
}

export async function recordComplaint(
  auth: AuthContext,
  { orderCode, ...input }: z.output<typeof staffComplaintSchema>,
) {
  assertBranchAccess(auth, input.branchId);
  const order = orderCode
    ? await prisma.order.findFirst({ where: { code: orderCode.toUpperCase(), branchId: input.branchId } })
    : null;
  if (orderCode && !order) throw invalidField('orderCode', 'Không có đơn này tại chi nhánh');
  const customer = await findCustomerByPhone(prisma, input.customerPhone);
  return saveComplaint(auth, {
    ...input,
    orderId: order?.id ?? null,
    customerId: order?.customerId ?? customer?.id ?? null,
  });
}

export async function listMyComplaints(auth: AuthContext) {
  const complaints = await prisma.complaint.findMany({
    where: { customerId: auth.userId },
    include: complaintInclude,
    orderBy: { id: 'desc' },
    take: 20,
  });
  return complaints.map((complaint) => ({ ...toComplaint(complaint), assignee: null }));
}

export async function listComplaints(auth: AuthContext, query: z.output<typeof complaintQuerySchema>) {
  const where: Prisma.ComplaintWhereInput = {
    branchId: getBranchFilter(auth, query.branchId),
    status: query.status,
  };
  const [complaints, total] = await Promise.all([
    prisma.complaint.findMany({ where, include: complaintInclude, orderBy: { id: 'desc' }, ...toPageArgs(query) }),
    prisma.complaint.count({ where }),
  ]);
  return toPaginated(complaints.map(toComplaint), total, query);
}

async function findManaged(auth: AuthContext, id: number) {
  const complaint = await prisma.complaint.findUnique({ where: { id } });
  if (!complaint) throw notFound('Không tìm thấy khiếu nại');
  assertBranchAccess(auth, complaint.branchId);
  return complaint;
}

const alreadyResolved = () => conflict('Khiếu nại đã được giải quyết');

export async function assignComplaint(auth: AuthContext, id: number, assigneeId: number) {
  const { branchId, description } = await findManaged(auth, id);
  const isMember = await prisma.branchMember.count({ where: { branchId, userId: assigneeId } });
  if (!isMember) throw invalidField('assigneeId', 'Người này không thuộc chi nhánh');
  const { count } = await prisma.complaint.updateMany({
    where: { id, status: { in: OPEN_STATUSES } },
    data: { assigneeId, status: 'PROCESSING' },
  });
  if (count === 0) throw alreadyResolved();
  await notify({
    userIds: [assigneeId].filter((userId) => userId !== auth.userId),
    title: 'Bạn được giao xử lý khiếu nại',
    body: description.slice(0, 255),
    link: COMPLAINTS_LINK,
  });
}

export async function resolveComplaint(
  auth: AuthContext,
  id: number,
  { isAccepted, resolution, compensation }: z.output<typeof complaintResolveSchema>,
) {
  const { customerId, orderId, status } = await findManaged(auth, id);
  if (compensation && !customerId) {
    throw invalidField('compensation', 'Khách chưa có tài khoản nên không tặng voucher được');
  }
  if (compensation && !isAccepted) throw invalidField('compensation', 'Chỉ bồi thường khi chấp nhận khiếu nại');
  const voucherCode = await prisma.$transaction(async (tx) => {
    const { count } = await tx.complaint.updateMany({
      where: { id, status: { in: OPEN_STATUSES } },
      data: { status: isAccepted ? 'RESOLVED' : 'REJECTED', resolution, resolvedAt: new Date() },
    });
    if (count === 0) throw alreadyResolved();
    const voucher =
      compensation && customerId
        ? await createPersonalVoucher(tx, {
            customerId,
            amount: compensation,
            validDays: COMPENSATION_DAYS,
            name: 'Bồi thường khiếu nại',
            createdById: auth.userId,
          })
        : null;
    if (voucher) await tx.complaint.update({ where: { id }, data: { voucherId: voucher.id } });
    await recordAudit(tx, auth, {
      action: isAccepted ? 'complaint.resolve' : 'complaint.reject',
      entity: 'complaint',
      entityId: id,
      before: { status },
      after: { resolution, compensation },
    });
    return voucher?.code ?? null;
  });
  if (!customerId) return;
  await notify({
    userIds: [customerId],
    title: 'Khiếu nại của bạn đã được trả lời',
    body: `${resolution}${voucherCode ? ` Tặng bạn mã ${voucherCode}` : ''}`.slice(0, 255),
    link: orderId ? `/orders/${orderId}` : '/rewards',
  });
}
