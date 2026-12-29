import {
  PERMISSIONS,
  type Task,
  type taskQuerySchema,
  type taskSchema,
  type taskStatusSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, forbidden, invalidField, notFound } from '../../lib/app-error';
import {
  type AuthContext,
  assertBranchAccess,
  assertPermission,
  can,
  getBranchFilter,
  hasBranchAccess,
} from '../../lib/auth-context';
import { toIso } from '../../lib/iso-date';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { personSelect, toPerson } from '../../lib/person';
import { activeStaffWhere } from '../employees/employee.service';
import { notify } from '../notifications/notification.service';

const MY_TASKS_LINK = '/dashboard/tasks?tab=mine';
const MANAGED_TASKS_LINK = '/dashboard/tasks?tab=managed';
const OPEN_STATUSES = ['TODO', 'DOING'] as const;

const taskInclude = {
  branch: { select: { id: true, name: true } },
  assignee: personSelect,
  createdBy: personSelect,
} satisfies Prisma.TaskInclude;

const isOpen = (status: string) => OPEN_STATUSES.some((open) => open === status);

const toTask = (task: Prisma.TaskGetPayload<{ include: typeof taskInclude }>): Task => ({
  id: task.id,
  branch: task.branch,
  title: task.title,
  description: task.description,
  priority: task.priority,
  status: task.status,
  assignee: task.assignee && toPerson(task.assignee),
  dueAt: toIso(task.dueAt),
  isOverdue: isOpen(task.status) && task.dueAt !== null && task.dueAt < new Date(),
  completionNote: task.completionNote,
  createdBy: toPerson(task.createdBy),
  completedAt: toIso(task.completedAt),
  createdAt: task.createdAt.toISOString(),
});

export async function listTasks(auth: AuthContext, query: z.output<typeof taskQuerySchema>) {
  if (query.scope === 'managed') assertPermission(auth, PERMISSIONS.TASK_MANAGE);
  const where: Prisma.TaskWhereInput = {
    status: query.status ?? { not: 'CANCELLED' },
    ...(query.scope === 'mine'
      ? { OR: [{ assigneeId: auth.userId }, { assigneeId: null, branchId: { in: auth.branchIds } }] }
      : { branchId: getBranchFilter(auth, query.branchId) }),
  };
  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      include: taskInclude,
      orderBy: [{ status: 'asc' }, { dueAt: { sort: 'asc', nulls: 'last' } }, { id: 'desc' }],
      ...toPageArgs(query),
    }),
    prisma.task.count({ where }),
  ]);
  return toPaginated(tasks.map(toTask), total, query);
}

async function assertAssignee(branchId: number, assigneeId: number | null) {
  if (!assigneeId) return;
  const isActive = await prisma.user.count({ where: { ...activeStaffWhere(branchId), id: assigneeId } });
  if (!isActive) throw invalidField('assigneeId', 'Người này không làm việc tại chi nhánh');
}

const notifyAssignee = (auth: AuthContext, { assigneeId, title }: { assigneeId: number | null; title: string }) =>
  notify({
    userIds: assigneeId && assigneeId !== auth.userId ? [assigneeId] : [],
    title: 'Bạn được giao việc mới',
    body: title,
    link: MY_TASKS_LINK,
  });

export async function createTask(auth: AuthContext, input: z.output<typeof taskSchema>) {
  assertBranchAccess(auth, input.branchId);
  await assertAssignee(input.branchId, input.assigneeId);
  const task = await prisma.task.create({ data: { ...input, createdById: auth.userId } });
  await notifyAssignee(auth, task);
  return { id: task.id };
}

export async function updateTask(auth: AuthContext, id: number, { branchId, ...input }: z.output<typeof taskSchema>) {
  const current = await prisma.task.findUnique({ where: { id } });
  if (!current) throw notFound('Không tìm thấy công việc');
  assertBranchAccess(auth, current.branchId);
  if (branchId !== current.branchId) throw invalidField('branchId', 'Không đổi được chi nhánh của công việc');
  await assertAssignee(branchId, input.assigneeId);
  const { count } = await prisma.task.updateMany({ where: { id, status: { in: [...OPEN_STATUSES] } }, data: input });
  if (count === 0) throw conflict('Công việc đã kết thúc, không sửa được');
  if (current.assigneeId !== input.assigneeId) await notifyAssignee(auth, input);
}

export async function updateTaskStatus(
  auth: AuthContext,
  id: number,
  { status, note }: z.output<typeof taskStatusSchema>,
) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw notFound('Không tìm thấy công việc');
  const canManage = can(auth, PERMISSIONS.TASK_MANAGE) && hasBranchAccess(auth, task.branchId);
  const isWorker = task.assigneeId === auth.userId || (!task.assigneeId && auth.branchIds.includes(task.branchId));
  if (!canManage && !isWorker) throw notFound('Không tìm thấy công việc');
  if (!canManage && (status === 'CANCELLED' || !isOpen(task.status))) throw forbidden();
  const isDone = status === 'DONE';
  const { count } = await prisma.task.updateMany({
    where: { id, status: task.status },
    data: {
      status,
      completionNote: isDone ? note : task.completionNote,
      completedAt: isDone ? new Date() : null,
      ...(!task.assigneeId && isWorker && { assigneeId: auth.userId }),
    },
  });
  if (count === 0) throw conflict('Công việc vừa được cập nhật, hãy tải lại');
  if (!isDone || task.createdById === auth.userId) return;
  await notify({
    userIds: [task.createdById],
    title: 'Công việc đã xong',
    body: `${auth.fullName}: ${task.title}`.slice(0, 255),
    link: MANAGED_TASKS_LINK,
  });
}
