import type {
  Announcement,
  AnnouncementReaders,
  announcementQuerySchema,
  announcementSchema,
} from '@restaurant/shared';
import type { z } from 'zod';
import { prisma } from '../../config/database';
import type { Prisma } from '../../generated/prisma/client';
import { forbidden, notFound } from '../../lib/app-error';
import { type AuthContext, assertBranchAccess } from '../../lib/auth-context';
import { toPageArgs, toPaginated } from '../../lib/pagination';
import { recordAudit } from '../audit/audit.service';
import { getActiveBranch } from '../branches/branch.service';
import { notify } from '../notifications/notification.service';

const visibleTo = (auth: AuthContext): Prisma.AnnouncementWhereInput =>
  auth.hasAllBranches ? {} : { OR: [{ branchId: null }, { branchId: { in: auth.branchIds } }] };

const audienceOf = (branchId: number | null) =>
  ({ status: 'ACTIVE', branches: { some: branchId === null ? {} : { branchId } } }) satisfies Prisma.UserWhereInput;

function assertStaff(auth: AuthContext) {
  if (!auth.hasAllBranches && auth.branchIds.length === 0) throw forbidden('Chỉ nhân viên mới xem được thông báo này');
}

export async function listAnnouncements(auth: AuthContext, query: z.output<typeof announcementQuerySchema>) {
  assertStaff(auth);
  const where = visibleTo(auth);
  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true } },
        author: { select: { fullName: true } },
        reads: { where: { userId: auth.userId } },
        _count: { select: { reads: true } },
      },
      orderBy: [{ isPinned: 'desc' }, { id: 'desc' }],
      ...toPageArgs(query),
    }),
    prisma.announcement.count({ where }),
  ]);
  const items = announcements.map(
    ({ id, branch, title, body, isPinned, author, authorId, reads, _count, createdAt }): Announcement => ({
      id,
      branch,
      title,
      body,
      isPinned,
      author: author.fullName,
      isRead: reads.length > 0 || authorId === auth.userId,
      readCount: _count.reads,
      createdAt: createdAt.toISOString(),
    }),
  );
  return toPaginated(items, total, query);
}

export async function createAnnouncement(auth: AuthContext, input: z.output<typeof announcementSchema>) {
  if (input.branchId === null) {
    if (!auth.hasAllBranches) throw forbidden('Chọn chi nhánh bạn quản lý');
  } else {
    assertBranchAccess(auth, input.branchId);
    await getActiveBranch(prisma, input.branchId);
  }
  const { id } = await prisma.announcement.create({ data: { ...input, authorId: auth.userId } });
  await recordAudit(prisma, auth, {
    action: 'announcement.create',
    entity: 'announcement',
    entityId: id,
    after: { title: input.title, branchId: input.branchId },
  });
  const audience = await prisma.user.findMany({ where: audienceOf(input.branchId), select: { id: true } });
  await notify({
    userIds: audience.map((user) => user.id).filter((userId) => userId !== auth.userId),
    title: 'Thông báo nội bộ',
    body: input.title,
    link: '/dashboard/announcements',
  });
  return { id };
}

async function findManaged(auth: AuthContext, id: number) {
  const announcement = await prisma.announcement.findUnique({ where: { id } });
  if (!announcement) throw notFound('Không tìm thấy thông báo');
  if (announcement.branchId !== null) assertBranchAccess(auth, announcement.branchId);
  else if (!auth.hasAllBranches) throw forbidden();
  return announcement;
}

export async function deleteAnnouncement(auth: AuthContext, id: number) {
  const { title, body, branchId } = await findManaged(auth, id);
  await prisma.announcement.delete({ where: { id } });
  await recordAudit(prisma, auth, {
    action: 'announcement.delete',
    entity: 'announcement',
    entityId: id,
    before: { title, body, branchId },
  });
}

export async function confirmRead(auth: AuthContext, id: number) {
  assertStaff(auth);
  const announcement = await prisma.announcement.findFirst({ where: { id, ...visibleTo(auth) } });
  if (!announcement) throw notFound('Không tìm thấy thông báo');
  await prisma.announcementRead.createMany({
    data: [{ announcementId: id, userId: auth.userId }],
    skipDuplicates: true,
  });
}

export async function listReaders(auth: AuthContext, id: number): Promise<AnnouncementReaders> {
  const { branchId, authorId } = await findManaged(auth, id);
  const [reads, audience] = await Promise.all([
    prisma.announcementRead.findMany({
      where: { announcementId: id },
      include: { user: { select: { fullName: true } } },
      orderBy: { readAt: 'asc' },
    }),
    prisma.user.findMany({
      where: { ...audienceOf(branchId), id: { not: authorId } },
      select: { id: true, fullName: true },
      orderBy: { fullName: 'asc' },
    }),
  ]);
  const readIds = new Set(reads.map(({ userId }) => userId));
  return {
    read: reads.map(({ userId, user, readAt }) => ({ id: userId, name: user.fullName, readAt: readAt.toISOString() })),
    unread: audience.filter((user) => !readIds.has(user.id)).map((user) => ({ id: user.id, name: user.fullName })),
  };
}
