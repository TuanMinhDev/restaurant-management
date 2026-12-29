import {
  ACTIVE_RESERVATION_STATUSES,
  DEFAULT_VISIT_MINUTES,
  PERMISSIONS,
  type Reservation,
  addDays,
  type customerReservationSchema,
  endOfStoreDay,
  getStoreDate,
  getStoreTime,
  isWithinTimeRange,
  type reservationQuerySchema,
  type staffReservationSchema,
  startOfStoreDay,
} from '@restaurant/shared';
import type { z } from 'zod';
import { type DbClient, prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, invalidField, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess, can, hasBranchAccess } from '../../lib/auth-context';
import { formatStoreDateTime } from '../../lib/store-date-time';
import { findBranchUserIds } from '../auth/auth.repository';
import { getActiveBranch } from '../branches/branch.service';
import { findCustomerByPhone } from '../customers/customer.lookup';
import { notify } from '../notifications/notification.service';
import { createVisit, findUsableTable } from './dining-session.service';

const MINUTE_MS = 60_000;
const MAX_DAYS_AHEAD = 60;
const MAX_ACTIVE_PER_CUSTOMER = 3;
const STAFF_LINK = '/dashboard/tables?tab=reservations';
const CUSTOMER_LINK = '/reservations';

const reservationInclude = {
  branch: { select: { id: true, name: true } },
  table: { select: { id: true, name: true } },
} satisfies Prisma.ReservationInclude;

const toReservation = (
  reservation: Prisma.ReservationGetPayload<{ include: typeof reservationInclude }>,
): Reservation => ({
  id: reservation.id,
  branch: reservation.branch,
  table: reservation.table,
  sessionId: reservation.sessionId,
  customerName: reservation.customerName,
  customerPhone: reservation.customerPhone,
  guests: reservation.guests,
  isWaitlist: reservation.isWaitlist,
  startsAt: reservation.startsAt.toISOString(),
  endsAt: reservation.endsAt.toISOString(),
  status: reservation.status,
  note: reservation.note,
  cancelReason: reservation.cancelReason,
  createdAt: reservation.createdAt.toISOString(),
});

const getEnd = (startsAt: Date) => new Date(startsAt.getTime() + DEFAULT_VISIT_MINUTES * MINUTE_MS);

async function assertBookable(branchId: number, startsAt: Date) {
  const branch = await getActiveBranch(prisma, branchId);
  if (startsAt.getTime() < Date.now()) throw invalidField('startsAt', 'Chọn giờ trong tương lai');
  if (startsAt > endOfStoreDay(addDays(getStoreDate(), MAX_DAYS_AHEAD))) {
    throw invalidField('startsAt', `Chỉ nhận đặt bàn trước ${MAX_DAYS_AHEAD} ngày`);
  }
  if (!isWithinTimeRange(getStoreTime(startsAt), branch.openTime, branch.closeTime)) {
    throw invalidField('startsAt', `Chi nhánh mở cửa từ ${branch.openTime} đến ${branch.closeTime}`);
  }
}

async function holdTable(
  tx: DbClient,
  reservation: { branchId: number; startsAt: Date; endsAt: Date },
  tableId: number,
  exceptId?: number,
) {
  await tx.$queryRaw`SELECT id FROM dining_tables WHERE id = ${tableId} FOR UPDATE`;
  await findUsableTable(tx, reservation.branchId, tableId);
  const overlapping = await tx.reservation.findFirst({
    where: {
      id: { not: exceptId },
      tableId,
      status: 'CONFIRMED',
      startsAt: { lt: reservation.endsAt },
      endsAt: { gt: reservation.startsAt },
    },
  });
  if (overlapping) {
    throw invalidField(
      'tableId',
      `Bàn đã giữ cho ${overlapping.customerName} lúc ${getStoreTime(overlapping.startsAt)}`,
    );
  }
}

export async function listReservations(auth: AuthContext, { branchId, date }: z.output<typeof reservationQuerySchema>) {
  assertBranchAccess(auth, branchId);
  const reservations = await prisma.reservation.findMany({
    where: { branchId, startsAt: { gte: startOfStoreDay(date), lte: endOfStoreDay(date) } },
    include: reservationInclude,
    orderBy: { startsAt: 'asc' },
  });
  return reservations.map(toReservation);
}

export async function listMyReservations(auth: AuthContext) {
  const reservations = await prisma.reservation.findMany({
    where: { customerId: auth.userId },
    include: reservationInclude,
    orderBy: { startsAt: 'desc' },
    take: 20,
  });
  return reservations.map(toReservation);
}

export async function requestReservation(auth: AuthContext, input: z.output<typeof customerReservationSchema>) {
  await assertBookable(input.branchId, input.startsAt);
  const activeCount = await prisma.reservation.count({
    where: { customerId: auth.userId, status: { in: ACTIVE_RESERVATION_STATUSES }, endsAt: { gt: new Date() } },
  });
  if (activeCount >= MAX_ACTIVE_PER_CUSTOMER) {
    throw conflict(`Bạn đang có ${activeCount} lượt đặt bàn, hãy hủy bớt trước khi đặt thêm`);
  }
  const { id } = await prisma.reservation.create({
    data: { ...input, endsAt: getEnd(input.startsAt), customerId: auth.userId, createdById: auth.userId },
  });
  await notify({
    userIds: await findBranchUserIds(prisma, input.branchId, PERMISSIONS.ORDER_CREATE),
    title: 'Có khách đặt bàn',
    body: `${input.customerName}, ${input.guests} khách, ${formatStoreDateTime(input.startsAt)}`,
    link: STAFF_LINK,
  });
  return { id };
}

export async function createReservation(auth: AuthContext, input: z.output<typeof staffReservationSchema>) {
  assertBranchAccess(auth, input.branchId);
  const startsAt = input.isWaitlist ? new Date() : input.startsAt;
  if (!input.isWaitlist) await assertBookable(input.branchId, startsAt);
  const customer = await findCustomerByPhone(prisma, input.customerPhone);
  const data = {
    ...input,
    startsAt,
    endsAt: getEnd(startsAt),
    tableId: input.isWaitlist ? null : input.tableId,
    customerId: customer?.id ?? null,
    status: 'CONFIRMED' as const,
    createdById: auth.userId,
  };
  return prisma.$transaction(async (tx) => {
    if (data.tableId) await holdTable(tx, data, data.tableId);
    const { id } = await tx.reservation.create({ data });
    return { id };
  });
}

async function findManaged(auth: AuthContext, id: number) {
  const reservation = await prisma.reservation.findUnique({ where: { id }, include: { branch: true } });
  if (!reservation) throw notFound('Không tìm thấy lượt đặt bàn');
  assertBranchAccess(auth, reservation.branchId);
  return reservation;
}

const reservationChanged = () => conflict('Lượt đặt bàn vừa thay đổi, hãy tải lại', 'RESERVATION_CHANGED');
const isActive = { in: ACTIVE_RESERVATION_STATUSES };

export async function confirmReservation(auth: AuthContext, id: number, tableId: number) {
  const reservation = await findManaged(auth, id);
  await prisma.$transaction(async (tx) => {
    await holdTable(tx, reservation, tableId, id);
    const { count } = await tx.reservation.updateMany({
      where: { id, status: isActive },
      data: { status: 'CONFIRMED', tableId },
    });
    if (count === 0) throw reservationChanged();
  });
  if (reservation.customerId && reservation.status === 'PENDING') {
    await notify({
      userIds: [reservation.customerId],
      title: 'Đã giữ bàn cho bạn',
      body: `${reservation.branch.name}, ${formatStoreDateTime(reservation.startsAt)}`,
      link: CUSTOMER_LINK,
    });
  }
}

export async function seatReservation(auth: AuthContext, id: number, tableId: number) {
  const reservation = await findManaged(auth, id);
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.reservation.updateMany({
      where: { id, status: isActive },
      data: { status: 'SEATED', tableId },
    });
    if (count === 0) throw reservationChanged();
    await findUsableTable(tx, reservation.branchId, tableId);
    const session = await createVisit(tx, auth, {
      branchId: reservation.branchId,
      tableId,
      guests: reservation.guests,
      customerId: reservation.customerId,
    });
    await tx.reservation.update({ where: { id }, data: { sessionId: session.id } });
    return { id: session.id };
  });
}

export async function cancelReservation(auth: AuthContext, id: number, reason: string) {
  const reservation = await prisma.reservation.findUnique({ where: { id } });
  const isStaff = reservation && can(auth, PERMISSIONS.ORDER_CREATE) && hasBranchAccess(auth, reservation.branchId);
  if (!reservation || (!isStaff && reservation.customerId !== auth.userId)) {
    throw notFound('Không tìm thấy lượt đặt bàn');
  }
  const { count } = await prisma.reservation.updateMany({
    where: { id, status: isActive },
    data: { status: 'CANCELLED', cancelReason: reason },
  });
  if (count === 0) throw reservationChanged();
  const isByOwner = reservation.customerId === auth.userId;
  const staffIds = isByOwner ? await findBranchUserIds(prisma, reservation.branchId, PERMISSIONS.ORDER_CREATE) : [];
  await notify({
    userIds: isByOwner ? staffIds : reservation.customerId ? [reservation.customerId] : [],
    title: 'Đặt bàn đã hủy',
    body: `${reservation.customerName}, ${formatStoreDateTime(reservation.startsAt)}: ${reason}`.slice(0, 255),
    link: isByOwner ? STAFF_LINK : CUSTOMER_LINK,
  });
}

export async function markNoShow(auth: AuthContext, id: number) {
  const { startsAt } = await findManaged(auth, id);
  if (startsAt.getTime() > Date.now()) throw conflict('Chưa đến giờ khách hẹn');
  const { count } = await prisma.reservation.updateMany({
    where: { id, status: isActive },
    data: { status: 'NO_SHOW' },
  });
  if (count === 0) throw reservationChanged();
}
