import { PERMISSIONS, addDays, getStoreDate, getStoreTime } from '@restaurant/shared';
import { prisma } from '../../config/database';
import { findBranchUserIds } from '../auth/auth.repository';
import type { Reminder } from './reminder.types';

const MINUTE_MS = 60_000;
const STAFF_NOTICE_MINUTES = 30;
const CUSTOMER_NOTICE_MINUTES = 120;
const MAINTENANCE_NOTICE_DAYS = 3;
const OPEN_COMPLAINT_HOURS = 24;

export async function findReservationReminders(now: Date): Promise<Reminder[]> {
  const reservations = await prisma.reservation.findMany({
    where: {
      status: 'CONFIRMED',
      isWaitlist: false,
      startsAt: { gt: now, lte: new Date(now.getTime() + CUSTOMER_NOTICE_MINUTES * MINUTE_MS) },
    },
    include: { branch: { select: { name: true } }, table: { select: { name: true } } },
  });
  const reminders = await Promise.all(
    reservations.map(async ({ id, branchId, branch, table, customerId, customerName, guests, startsAt }) => {
      const time = getStoreTime(startsAt);
      const forCustomer: Reminder[] = customerId
        ? [
            {
              key: `reservation-customer:${id}:${startsAt.getTime()}`,
              userIds: [customerId],
              title: 'Sắp đến giờ đặt bàn',
              body: `${branch.name} lúc ${time}, ${guests} khách`,
              link: '/reservations',
            },
          ]
        : [];
      if (startsAt.getTime() - now.getTime() > STAFF_NOTICE_MINUTES * MINUTE_MS) return forCustomer;
      return [
        ...forCustomer,
        {
          key: `reservation-staff:${id}:${startsAt.getTime()}`,
          userIds: await findBranchUserIds(prisma, branchId, PERMISSIONS.ORDER_CREATE),
          title: 'Khách đặt bàn sắp đến',
          body: `${customerName} lúc ${time}, ${guests} khách, ${table?.name ?? 'chưa xếp bàn'}`,
          link: '/dashboard/tables?tab=reservations',
        },
      ];
    }),
  );
  return reminders.flat();
}

export async function findTaskReminders(now: Date): Promise<Reminder[]> {
  const tasks = await prisma.task.findMany({ where: { status: { in: ['TODO', 'DOING'] }, dueAt: { lte: now } } });
  return Promise.all(
    tasks.map(async ({ id, branchId, assigneeId, title, dueAt }) => ({
      key: `task:${id}:${dueAt?.getTime()}`,
      userIds: [
        ...(assigneeId ? [assigneeId] : []),
        ...(await findBranchUserIds(prisma, branchId, PERMISSIONS.TASK_MANAGE)),
      ],
      title: 'Công việc quá hạn',
      body: title,
      link: '/dashboard/tasks',
    })),
  );
}

export async function findMaintenanceReminders(now: Date): Promise<Reminder[]> {
  const assets = await prisma.asset.findMany({
    where: {
      status: { not: 'RETIRED' },
      nextMaintenanceOn: { lte: addDays(getStoreDate(now), MAINTENANCE_NOTICE_DAYS) },
    },
  });
  return Promise.all(
    assets.map(async ({ id, branchId, name, nextMaintenanceOn }) => ({
      key: `maintenance:${id}:${nextMaintenanceOn}`,
      userIds: await findBranchUserIds(prisma, branchId, PERMISSIONS.ASSET_MANAGE),
      title: 'Thiết bị đến hạn bảo trì',
      body: `${name}, hạn ngày ${nextMaintenanceOn}`,
      link: '/dashboard/assets',
    })),
  );
}

export async function findComplaintReminders(now: Date): Promise<Reminder[]> {
  const complaints = await prisma.complaint.findMany({
    where: { status: 'OPEN', createdAt: { lte: new Date(now.getTime() - OPEN_COMPLAINT_HOURS * 60 * MINUTE_MS) } },
  });
  return Promise.all(
    complaints.map(async ({ id, branchId, customerName }) => ({
      key: `complaint:${id}`,
      userIds: await findBranchUserIds(prisma, branchId, PERMISSIONS.FEEDBACK_MANAGE),
      title: 'Khiếu nại chưa ai xử lý',
      body: `${customerName} đã chờ hơn ${OPEN_COMPLAINT_HOURS} giờ`,
      link: '/dashboard/feedback?tab=complaints',
    })),
  );
}
