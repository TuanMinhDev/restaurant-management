import { PERMISSIONS, addDays, getBusinessDate, getStoreDate, toBusinessDateTime } from '@restaurant/shared';
import { prisma } from '../../config/database';
import { findBranchUserIds } from '../auth/auth.repository';
import { activeStaffWhere } from '../employees/employee.service';
import type { Reminder } from './reminder.types';

const DAY_MS = 86_400_000;
const CONTRACT_NOTICE_DAYS = 30;

export async function findRegistrationReminders(now: Date): Promise<Reminder[]> {
  const schedules = await prisma.schedule.findMany({
    where: { status: 'OPEN', registrationDeadline: { gt: now, lte: new Date(now.getTime() + DAY_MS) } },
  });
  return Promise.all(
    schedules.map(async ({ id, branchId, weekStart, registrationDeadline }) => {
      const users = await prisma.user.findMany({
        where: {
          ...activeStaffWhere(branchId),
          positions: { some: {} },
          registrations: { none: { shift: { scheduleId: id } } },
          assignments: { none: { shift: { scheduleId: id } } },
        },
        select: { id: true },
      });
      return {
        key: `registration:${id}:${registrationDeadline.getTime()}`,
        userIds: users.map((user) => user.id),
        title: 'Sắp hết hạn đăng ký ca',
        body: `Bạn chưa đăng ký ca cho tuần bắt đầu ngày ${weekStart}`,
        link: '/dashboard/my-work?tab=register',
      };
    }),
  );
}

export async function findContractReminders(now: Date): Promise<Reminder[]> {
  const today = getStoreDate(now);
  const employees = await prisma.employee.findMany({
    where: { status: 'WORKING', contractEndsOn: { gte: today, lte: addDays(today, CONTRACT_NOTICE_DAYS) } },
    include: { user: { select: { fullName: true, branches: { select: { branchId: true } } } } },
  });
  return Promise.all(
    employees.map(async ({ userId, contractEndsOn, user }) => {
      const managers = await Promise.all(
        user.branches.map(({ branchId }) => findBranchUserIds(prisma, branchId, PERMISSIONS.EMPLOYEE_MANAGE)),
      );
      return {
        key: `contract:${userId}:${contractEndsOn}`,
        userIds: managers.flat().filter((managerId) => managerId !== userId),
        title: 'Hợp đồng sắp hết hạn',
        body: `${user.fullName}, hết hạn ngày ${contractEndsOn}`,
        link: '/dashboard/employees',
      };
    }),
  );
}

export async function findChecklistReminders(now: Date): Promise<Reminder[]> {
  const date = getBusinessDate(now);
  const templates = await prisma.checklistTemplate.findMany({
    where: {
      isActive: true,
      dueTime: { not: null },
      branch: { status: 'ACTIVE' },
      items: { some: { isActive: true, checks: { none: { date } } } },
    },
  });
  const overdue = templates.filter(({ dueTime }) => dueTime && toBusinessDateTime(date, dueTime) < now);
  return Promise.all(
    overdue.map(async ({ id, branchId, name, dueTime }) => ({
      key: `checklist:${id}:${date}`,
      userIds: await findBranchUserIds(prisma, branchId, PERMISSIONS.CHECKLIST_MANAGE),
      title: 'Checklist chưa xong',
      body: `${name} cần xong trước ${dueTime}`,
      link: '/dashboard/checklists',
    })),
  );
}
