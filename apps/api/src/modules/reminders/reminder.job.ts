import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import { sendDueReminders } from './reminder.service';

const INTERVAL_MS = 60_000;
const SCOPE = 'reminders';

let lastCheckedSlot = 0;

async function claimSlot(slot: number) {
  const { count } = await prisma.changeSignal.updateMany({
    where: { scope: SCOPE, version: { lt: slot } },
    data: { version: slot },
  });
  if (count) return true;
  const created = await prisma.changeSignal.createMany({
    data: [{ scope: SCOPE, version: slot }],
    skipDuplicates: true,
  });
  return created.count > 0;
}

export async function runDueReminders() {
  const slot = Math.floor(Date.now() / INTERVAL_MS);
  if (slot <= lastCheckedSlot) return;
  lastCheckedSlot = slot;
  try {
    if (await claimSlot(slot)) await sendDueReminders();
  } catch (error) {
    logger.error({ err: error }, 'Gửi lời nhắc bị lỗi');
  }
}
