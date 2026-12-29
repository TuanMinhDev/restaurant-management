import type { NotificationList } from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import { signalNotifications } from '../sync/signal.service';

export interface NotificationInput {
  userIds: number[];
  orderId?: number;
  link?: string;
  title: string;
  body: string;
}

const LIST_LIMIT = 30;

export async function createNotifications(db: DbClient, { userIds, ...content }: NotificationInput) {
  if (userIds.length) {
    await db.notification.createMany({ data: userIds.map((userId) => ({ ...content, userId })) });
  }
}

export async function notify({ userIds, ...content }: NotificationInput) {
  const recipients = [...new Set(userIds)];
  await createNotifications(prisma, { userIds: recipients, ...content });
  await signalNotifications(recipients);
}

export async function listNotifications(userId: number): Promise<NotificationList> {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({ where: { userId }, orderBy: { id: 'desc' }, take: LIST_LIMIT }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return {
    unreadCount,
    items: notifications.map(({ id, orderId, link, title, body, readAt, createdAt }) => ({
      id,
      orderId,
      link,
      title,
      body,
      readAt: readAt?.toISOString() ?? null,
      createdAt: createdAt.toISOString(),
    })),
  };
}

export async function markAsRead(userId: number, id?: number) {
  await prisma.notification.updateMany({ where: { userId, id, readAt: null }, data: { readAt: new Date() } });
}
