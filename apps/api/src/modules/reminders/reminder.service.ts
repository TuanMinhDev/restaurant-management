import { prisma } from '../../config/database';
import { signalNotifications } from '../sync/signal.service';
import { createNotifications } from '../notifications/notification.service';
import { findChecklistReminders, findContractReminders, findRegistrationReminders } from './operation.reminders';
import { findLateOrderReminders, findStockReminders } from './inventory.reminders';
import type { Reminder } from './reminder.types';
import {
  findComplaintReminders,
  findMaintenanceReminders,
  findReservationReminders,
  findTaskReminders,
} from './service.reminders';
import { findMissingCheckInReminders, findMissingCheckOutReminders, findShiftStartReminders } from './shift.reminders';

const LOG_RETENTION_MS = 90 * 86_400_000;

const FINDERS = [
  findShiftStartReminders,
  findMissingCheckInReminders,
  findMissingCheckOutReminders,
  findRegistrationReminders,
  findContractReminders,
  findChecklistReminders,
  findStockReminders,
  findLateOrderReminders,
  findReservationReminders,
  findTaskReminders,
  findMaintenanceReminders,
  findComplaintReminders,
];

async function sendOnce({ key, userIds, ...content }: Reminder) {
  if (userIds.length === 0) return false;
  const recipients = [...new Set(userIds)];
  const isNew = await prisma.$transaction(async (tx) => {
    const { count } = await tx.reminderLog.createMany({ data: [{ key }], skipDuplicates: true });
    if (count) await createNotifications(tx, { userIds: recipients, ...content });
    return count > 0;
  });
  if (isNew) await signalNotifications(recipients);
  return isNew;
}

async function skipSent(reminders: Reminder[]) {
  const sent = await prisma.reminderLog.findMany({ where: { key: { in: reminders.map(({ key }) => key) } } });
  const sentKeys = new Set(sent.map(({ key }) => key));
  return reminders.filter(({ key }) => !sentKeys.has(key));
}

export async function sendDueReminders() {
  const now = new Date();
  let sentCount = 0;
  for (const findReminders of FINDERS) {
    for (const reminder of await skipSent(await findReminders(now))) {
      if (await sendOnce(reminder)) sentCount += 1;
    }
  }
  await prisma.reminderLog.deleteMany({ where: { sentAt: { lt: new Date(now.getTime() - LOG_RETENTION_MS) } } });
  return sentCount;
}
